import { test, expect } from "@playwright/test";
import { apiPattern, jsonRoute } from "../helpers";

const item = "Sand Bed";

test.describe("Crafter", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("crafter-link").click();
    await expect(page).toHaveURL(/.*crafter/);
  });

  test("Should search and add an item", async ({ page }) => {
    await page.getByTestId("crafter-search").fill(item);
    await expect(page.getByTestId("crafter-search")).toHaveValue(item);
    await page.getByTestId("list-group-item").first().locator("button").click();
    await expect(page.getByTestId("selected-item").first()).toContainText(item);
  });

  test("Should add an item several times and check the counter", async ({
    page,
  }) => {
    const count = 3;
    await page.getByTestId("crafter-search").fill(item);
    for (let i = 0; i < count; i++) {
      await page
        .getByTestId("list-group-item")
        .first()
        .locator("button")
        .click();
    }
    await expect(
      page.getByTestId("selected-item").first().locator('input[type="number"]'),
    ).toHaveValue(count.toString());
  });

  test("Should add an item and copy it", async ({ page }) => {
    await page.getByTestId("crafter-search").fill(item);
    await page.getByTestId("list-group-item").first().locator("button").click();
    await page.getByTestId("crafter-copy-clipboard").click();
    await expect(page.getByTestId("crafter-copy-clipboard")).toBeVisible();
  });

  test("Should add an item and remove it", async ({ page }) => {
    await page.getByTestId("crafter-search").fill(item);
    await page.getByTestId("list-group-item").first().locator("button").click();
    await expect(page.getByTestId("selected-item")).toHaveCount(1);

    await page
      .getByTestId("selected-item")
      .locator("button[aria-label]")
      .click();
    await expect(page.getByTestId("selected-item")).toHaveCount(0);
    await expect(page.getByText("Nothing to craft yet")).toBeVisible();
  });

  test("Should show total materials for a crafted item", async ({ page }) => {
    await page.getByTestId("crafter-search").fill(item);
    await page.getByTestId("list-group-item").first().locator("button").click();

    const total = page.locator("#list-all-items");
    await expect(total).toBeVisible();
    await expect(total.getByTestId("ingredient").first()).toContainText("Fiber");
    await expect(total.getByTestId("ingredient").first()).toContainText("35");
  });

  test("Should add an item and share the recipe link", async ({ page }) => {
    let recipeBody: unknown = null;
    await page.route(apiPattern("recipes"), async (route) => {
      if (route.request().method() === "POST") {
        recipeBody = route.request().postDataJSON();
        return jsonRoute(route, { token: "recipe-token-123" });
      }
      return jsonRoute(route, {}, 404);
    });

    await page.getByTestId("crafter-search").fill(item);
    await page.getByTestId("list-group-item").first().locator("button").click();
    await page.getByTestId("share-crafter-btn").click();

    await expect(page.getByTestId("share-crafter-input")).toHaveValue(
      /\/crafter\?recipe=recipe-token-123/,
    );
    expect(recipeBody).toEqual({ items: [{ name: item, count: 1 }] });
  });
});
