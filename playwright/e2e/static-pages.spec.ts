import { test, expect } from "@playwright/test";
import { blockExternalAssets, mockJson, setEnglish } from "../helpers";

const ITEMS = [
  {
    name: "Sand Bed",
    category: "Interactables",
    crafting: [{ ingredients: [{ name: "Fiber", count: 35 }] }],
  },
  { name: "Fiber", category: "Resources" },
];

test.describe("Static pages and shared UI", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await mockJson(page, "**/json/items_min.json", ITEMS);
    await mockJson(page, "**/json/creatures_min.json", []);
    await mockJson(page, "**/json/tech_min.json", []);
    await mockJson(page, "**/json/perks_min.json", []);
  });

  test("loads the privacy page", async ({ page }) => {
    await page.goto("/privacy");

    await expect(
      page.getByRole("heading", { level: 2, name: "Privacy & Cookies Policy" }),
    ).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/privacy$/,
    );
  });

  test("shows the 404 page and returns home", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");

    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
    await expect(page.getByText("Oops! Page Not Found")).toBeVisible();

    await page.getByRole("link", { name: "Go Back to Home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "What do you need right now?" }),
    ).toBeVisible();

    await page.goto("/not-found");
    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
  });

  const enableCookieConsent = async (page: import("@playwright/test").Page) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "webdriver", {
        configurable: true,
        get: () => false,
      });
    });
  };

  test("accepts only necessary cookies and keeps analytics off", async ({
    page,
  }) => {
    await enableCookieConsent(page);
    await page.goto("/");

    await page
      .getByRole("button", { name: "Accept Necessary", exact: true })
      .click();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("acceptscookies")))
      .toBe("true");
    expect(
      await page.evaluate(() => localStorage.getItem("analytics-consent")),
    ).toBeNull();
  });

  test("accepts all cookies and enables analytics", async ({ page }) => {
    await enableCookieConsent(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Accept All", exact: true }).click();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("analytics-consent")))
      .toBe("true");
  });

  test("opens cookie preferences and saves them", async ({ page }) => {
    await enableCookieConsent(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Preferences", exact: true }).click();
    await expect(page.getByText("Cookie Preferences").first()).toBeVisible();
    await page
      .getByRole("button", { name: "Save Preferences", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("acceptscookies")))
      .toBe("true");
    expect(
      await page.evaluate(() => localStorage.getItem("analytics-consent")),
    ).toBeNull();
  });

  test("loads wiki and crafter under a language prefix", async ({ page }) => {
    await page.goto("/es/wiki");
    await expect(
      page.getByTestId("wiki-search").getByRole("button"),
    ).toHaveText("Buscar");
    await expect(page.getByTestId("wiki-content-area")).toContainText(
      "Cama de arena",
    );

    await page.goto("/es/crafter");
    await expect(page).toHaveURL(/\/es\/crafter$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Calculadora de crafteo/ }),
    ).toBeVisible();
  });
});
