import { test, expect } from "@playwright/test";
import { blockExternalAssets, jsonRoute, mockJson, setEnglish } from "../helpers";

const CREATURES = [
  { name: "Koa", category: "Creature" },
  { name: "Rupu", category: "Creature" },
];

const KOA_INFO = {
  name: "Koa",
  category: "Creature",
  health: 1234,
  tier: "T1",
  experiencie: 50,
  maps: ["Crater"],
  drops: [
    { name: "Fiber", chance: 100, minQuantity: 1, maxQuantity: 2, tier: "T1" },
  ],
  related: ["Rupu"],
};

test.describe("Creature Wiki Page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await mockJson(page, "**/json/creatures_min.json", CREATURES);
    await mockJson(page, "**/json/creatures/koa.json", KOA_INFO);
    await mockJson(page, "**/json/items_min.json", [
      { name: "Fiber", category: "Resources" },
    ]);
    await page.route("**/json/creatures/does_not_exist.json", (route) =>
      route.fulfill({ status: 404, body: "Not found" }),
    );
  });

  test("loads creature stats, drops and related creatures", async ({ page }) => {
    await page.goto("/creature/koa");

    const creature = page.getByTestId("wiki-creature");
    await expect(creature).toBeVisible({ timeout: 20000 });
    await expect(creature).toHaveAttribute("data-name", "Koa");
    await expect(page.locator("h1")).toContainText("Koa");
    await expect(page.getByText("1234", { exact: true })).toBeVisible();
    await expect(page.getByText("Crater", { exact: true })).toBeVisible();
    await expect(page.getByText("Fiber").first()).toBeVisible();
    await expect(page.getByText("Rupu").first()).toBeVisible();
  });

  test("redirects to the wiki when the creature does not exist", async ({ page }) => {
    await page.goto("/creature/does_not_exist");

    await expect(page).toHaveURL(/\/wiki$/, { timeout: 15000 });
    await expect(
      page.getByTestId("wiki-search").locator('input[type="search"]'),
    ).toBeVisible();
  });

  test("loads a creature page with a language prefix", async ({ page }) => {
    await page.goto("/es/creature/koa");

    await expect(page.getByTestId("wiki-creature")).toBeVisible({
      timeout: 20000,
    });
    await expect(page).toHaveURL(/\/es\/creature\/koa$/);
    await expect(page.locator("h1")).toContainText("Koa");
  });

  test("redirects to the wiki when the creature catalog fails", async ({
    page,
  }) => {
    await page.route("**/json/creatures_min.json", (route) =>
      route.fulfill({ status: 500, body: "Server error" }),
    );
    await page.goto("/creature/koa");

    await expect(page).toHaveURL(/\/wiki$/, { timeout: 15000 });
    await expect(
      page.getByTestId("wiki-search").locator('input[type="search"]'),
    ).toBeVisible();
  });
});
