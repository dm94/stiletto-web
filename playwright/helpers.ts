import type { Page, Route } from "@playwright/test";

/**
 * Matches an API path on any host except the local dev server, so frontend
 * routes such as /maps/5 never get intercepted by the API mocks.
 */
export const apiPattern = (path: string): RegExp =>
  new RegExp(
    `^(?!https?://(?:localhost|127\\.0\\.0\\.1))[^#]*/${path}(?:/|\\?|$)`,
  );

export const jsonRoute = (route: Route, data: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(data),
  });

export const mockJson = async (page: Page, pattern: string | RegExp, data: unknown) => {
  await page.route(pattern, (route) => jsonRoute(route, data));
};

export const blockExternalAssets = async (page: Page) => {
  await page.route("https://static.deeme.dev/**", (route) => route.abort());
  await page.route("https://raw.githubusercontent.com/**", (route) =>
    route.abort(),
  );
  await page.route("https://giscus.app/**", (route) => route.abort());
  await page.route("https://img.shields.io/**", (route) => route.abort());
  await page.route("https://badges.crowdin.net/**", (route) => route.abort());
  await page.route("https://api.github.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    }),
  );
};

export const setEnglish = async (page: Page) => {
  await page.addInitScript(() => {
    if (globalThis.localStorage.getItem("i18nextLng") === null) {
      globalThis.localStorage.setItem("i18nextLng", "en");
    }
  });
};

export const setSession = async (
  page: Page,
  discordId = "mock-discord-id",
) => {
  await page.addInitScript((id) => {
    globalThis.localStorage.setItem("token", "mock-test-token");
    globalThis.localStorage.setItem("discordid", id);
  }, discordId);
};

export const setColorInput = async (page: Page, selector: string, value: string) => {
  await page.locator(selector).evaluate((element, nextValue) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    setter?.call(input, nextValue);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
};
