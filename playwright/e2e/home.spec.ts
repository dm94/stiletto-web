import { test, expect, type Page } from "@playwright/test";
import { blockExternalAssets, mockJson, setEnglish } from "../helpers";

const ITEMS = [
  {
    name: "Sand Bed",
    category: "Interactables",
    crafting: [{ ingredients: [{ name: "Fiber", count: 35 }] }],
  },
  { name: "Fiber", category: "Resources" },
];

const statValue = (page: Page, label: string) =>
  page
    .locator("dl > div", { has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }) })
    .locator("dd");

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await mockJson(page, "**/json/items_min.json", ITEMS);
    await mockJson(page, "**/json/creatures_min.json", [{ name: "Koa" }]);
    await mockJson(page, "**/json/tech_min.json", [
      { name: "Vitamins", level: 1 },
      { name: "Equipment", level: 1 },
    ]);
    await mockJson(page, "**/json/perks_min.json", [
      { name: "Boltmaster I", description: "Perk description", cost: 1 },
    ]);
    await page.goto("/");
  });

  test("shows the hero, stats and navigation links", async ({ page }) => {
    await expect(
      page.getByRole("heading", { level: 1, name: "What do you need right now?" }),
    ).toBeVisible();
    await expect(page.getByTestId("crafter-link")).toBeVisible();
    await expect(page.getByTestId("maps-link")).toBeVisible();
    await expect(page.getByTestId("wiki-link")).toBeVisible();
    await expect(page.getByTestId("tech-link")).toBeVisible();
    await expect(page.getByTestId("perks-link")).toBeVisible();

    await expect(statValue(page, "items")).toHaveText("2");
    await expect(statValue(page, "creatures")).toHaveText("1");
    await expect(statValue(page, "tech nodes")).toHaveText("2");
    await expect(statValue(page, "perks")).toHaveText("1");
  });

  test("searches from home and opens the wiki with the query", async ({ page }) => {
    await page.getByLabel("Search the wiki").fill("Sand Bed");
    await page.getByLabel("Search the wiki").press("Enter");

    await expect(page).toHaveURL(/\/wiki\?s=Sand(%20|\+)Bed/);
    await expect(page.getByTestId("wiki-content-area")).toContainText("Sand Bed");
  });

  test("searches from the menu with Enter and opens the wiki", async ({ page }) => {
    const menuSearch = page.locator("header").getByRole("searchbox", {
      name: "Search",
    });
    await menuSearch.fill("Fiber");
    await menuSearch.press("Enter");

    await expect(page).toHaveURL(/\/wiki\?s=Fiber/);
    await expect(page.getByTestId("wiki-content-area")).toContainText("Fiber");
  });

  test("opens and closes the mobile menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const menuButton = page.getByRole("button", { name: "Menu" });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("crafter-link")).toBeVisible();

    await page.getByTestId("crafter-link").getByRole("link").click();
    await expect(page).toHaveURL(/\/crafter$/);
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("changes the language and keeps the current route", async ({ page }) => {
    await page.goto("/privacy");
    await page.getByTestId("change-languaje-btn").click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByRole("dialog").getByAltText("Spanish language").click();

    await expect(page).toHaveURL(/\/es\/privacy$/);
    await expect(
      page.getByRole("heading", { name: "Política de privacidad y cookies" }),
    ).toBeVisible();
  });
});
