import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import {
  ANALYTICS_CONSENT_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
} from "../config/analyticsConsentConstants";

type PostHogClient = typeof import("posthog-js").default;

const POSTHOG_KEY = import.meta.env.VITE_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;
let posthogClient: PostHogClient | null = null;
let posthogImport: Promise<PostHogClient | null> | null = null;
let isPostHogInitialized = false;

const hasAnalyticsConsent = (): boolean => {
  return globalThis?.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "true";
};

const loadPostHog = (): Promise<PostHogClient | null> => {
  if (posthogClient) {
    return Promise.resolve(posthogClient);
  }

  if (!posthogImport) {
    posthogImport = import("posthog-js")
      .then((module) => {
        posthogClient = module.default;
        return posthogClient;
      })
      .catch((error) => {
        console.error("Could not load PostHog:", error);
        posthogImport = null;
        return null;
      });
  }

  return posthogImport;
};

const shouldCaptureWithPostHog = (): boolean => {
  return Boolean(POSTHOG_KEY) && isPostHogInitialized && hasAnalyticsConsent();
};

const captureException = (
  exception: unknown,
  extraProperties?: Record<string, unknown>,
): void => {
  if (!posthogClient || !shouldCaptureWithPostHog()) {
    return;
  }

  if (typeof posthogClient.captureException === "function") {
    posthogClient.captureException(exception, extraProperties);
    return;
  }

  posthogClient.capture("exception_autocaptured", {
    exception: String(exception),
    ...extraProperties,
  });
};

const initializePostHog = (client: PostHogClient): void => {
  if (!POSTHOG_KEY || isPostHogInitialized) {
    return;
  }

  client.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false,
    capture_pageleave: true,
  });

  isPostHogInitialized = true;
};

const applyAnalyticsConsent = async (): Promise<void> => {
  if (!POSTHOG_KEY) {
    return;
  }

  if (hasAnalyticsConsent()) {
    const client = await loadPostHog();
    if (!client || !hasAnalyticsConsent()) {
      return;
    }
    initializePostHog(client);
    client.opt_in_capturing();
    return;
  }

  if (isPostHogInitialized && posthogClient) {
    posthogClient.opt_out_capturing();
    posthogClient.reset();
    isPostHogInitialized = false;
  }
};

export function PostHogPageView(): null {
  const location = useLocation();
  const [analyticsReady, setAnalyticsReady] = useState(false);

  useEffect(() => {
    const applyConsent = (): void => {
      void applyAnalyticsConsent().then(() => {
        setAnalyticsReady(isPostHogInitialized);
      });
    };

    applyConsent();

    const handleConsentUpdated = (): void => {
      applyConsent();
    };

    globalThis.addEventListener(
      COOKIE_CONSENT_UPDATED_EVENT,
      handleConsentUpdated,
    );

    return () => {
      globalThis.removeEventListener(
        COOKIE_CONSENT_UPDATED_EVENT,
        handleConsentUpdated,
      );
    };
  }, []);

  useEffect(() => {
    const handleUnhandledError = (event: ErrorEvent): void => {
      captureException(event.error ?? event.message, {
        source: "window.onerror",
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent): void => {
      captureException(event.reason, {
        source: "window.unhandledrejection",
      });
    };

    globalThis.addEventListener("error", handleUnhandledError);
    globalThis.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      globalThis.removeEventListener("error", handleUnhandledError);
      globalThis.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
    };
  }, []);

  useEffect(() => {
    if (analyticsReady && posthogClient && shouldCaptureWithPostHog()) {
      const currentUrl = `${globalThis.location.origin}${location.pathname}${location.search}${location.hash}`;
      posthogClient.capture("$pageview", {
        $current_url: currentUrl,
      });
    }
  }, [analyticsReady, location]);

  return null;
}
