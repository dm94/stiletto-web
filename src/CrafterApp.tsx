import ChangeLanguageModal from "@components/ChangeLanguageModal";
import ErrorBoundary from "@components/ErrorBoundary";
import Footer from "@components/Footer";
import Menu from "@components/Menu";
import NotificationList from "@components/Notifications/NotificationList";
import { PostHogPageView } from "@components/PostHogProvider";
import PWAReloadPrompt from "@components/PWAReloadPrompt";
import VanillaCookieConsent from "@components/VanillaCookieConsent";
import { supportedLanguages } from "@config/languages";
import { storeItem } from "@functions/services";
import { mcpToolResponse } from "@functions/utils";
import { normalizeWikiLanguage } from "@hooks/useLanguagePrefix";
import { useWebMCP, useWebMCPContext } from "@mcp-b/react-webmcp";
import { UserProvider } from "@store/userStore";
import i18next from "i18next";
import type React from "react";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router";
import { z } from "zod";
import AppRoutes from "./router";

const APP_PAGES = [
  "home",
  "crafter",
  "clanlist",
  "maps",
  "trades",
  "diplomacy",
  "auctions",
  "map",
  "tech",
  "perks",
  "wiki",
  "item",
  "creature",
] as const;

const NAVIGATE_DESCRIPTION = `Navigate to a Stiletto Web page. Available pages: ${APP_PAGES.join(", ")}`;

const CrafterApp: React.FC<{ hydrate?: boolean }> = ({ hydrate = false }) => {
  const [ready, setReady] = useState(!hydrate);
  useEffect(() => setReady(true), []);
  const navigate = useNavigate();
  const [showChangeLanguageModal, setShowChangeLanguageModal] =
    useState<boolean>(false);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  const language = i18next.language?.split("-")[0];

  useWebMCPContext(
    "stiletto_context",
    "Current Stiletto Web app state: active language and current page path",
    () => ({
      language: language ?? "en",
      currentPath: globalThis.location.pathname,
    }),
  );

  useWebMCP({
    name: "stiletto_navigate",
    description: NAVIGATE_DESCRIPTION,
    inputSchema: z.object({
      page: z.enum(APP_PAGES).describe("Target page name"),
    }),
    outputSchema: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        page: { type: "string" },
      },
      required: ["success", "page"],
    },
    annotations: {
      title: "Navigate to Page",
      readOnlyHint: false,
      idempotentHint: true,
    },
    execute: async ({ page }) => {
      const path = page === "home" ? "/" : `/${page}`;
      navigate(path);
      return { success: true, page };
    },
    formatOutput: (result) =>
      mcpToolResponse(`Navigated to ${result.page}`, result),
  });

  if (redirectTo != null) {
    navigate(redirectTo);
    setRedirectTo(null);
  }

  return (
    <UserProvider>
      <PostHogPageView />
      <Helmet
        htmlAttributes={{
          lang: language ?? "en",
        }}
      />
      <ErrorBoundary>
        {ready && (
          <Menu
            language={language ?? "en"}
            openLanguajeModal={() => {
              setShowChangeLanguageModal(true);
            }}
            setRedirectTo={(value: string) => setRedirectTo(value)}
          />
        )}
        <main className="shrink-0">
          <div className="container-fluid pt-4">
            {AppRoutes}
            {showChangeLanguageModal && (
              <ChangeLanguageModal
                switchLanguage={(lng: string) => switchLanguage(lng)}
                hideModal={() => setShowChangeLanguageModal(false)}
              />
            )}
          </div>
        </main>
        {ready && <Footer />}
      </ErrorBoundary>
      {ready && (
        <>
          <VanillaCookieConsent />
          <NotificationList />
          <PWAReloadPrompt />
        </>
      )}
    </UserProvider>
  );
};

function switchLanguage(lng: string): void {
  storeItem("i18nextLng", lng);
  i18next.changeLanguage(lng);

  const currentPath = globalThis.location.pathname;
  const pathSegments = currentPath.split("/").filter(Boolean);

  const supportedLangCodes = supportedLanguages.map((lang) => lang.key);
  const firstSegment = pathSegments[0];

  if (firstSegment && supportedLangCodes.includes(firstSegment)) {
    pathSegments.shift();
  }
  globalThis.location.pathname = normalizeWikiLanguage(
    `/${[lng, ...pathSegments].join("/")}`,
  );
}

export default CrafterApp;
