import { test, expect } from "@playwright/test";
import { blockExternalAssets, setEnglish } from "../helpers";

test.describe("Auction Timers Page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await page.goto("/auctions");
  });

  test("adds and removes timers", async ({ page }) => {
    const hours = page.locator("#hours");
    const addButton = page.getByRole("button", { name: "Add timer" });
    const removeButton = page.getByRole("button", { name: "Remove timer" });

    await expect(hours).toHaveCount(1);
    await expect(removeButton).toBeDisabled();

    await addButton.click();
    await expect(hours).toHaveCount(2);
    await expect(removeButton).toBeEnabled();

    await removeButton.click();
    await expect(hours).toHaveCount(1);
    await expect(removeButton).toBeDisabled();
  });

  test("toggles sound and controls a timer", async ({ page }) => {
    const soundOn = page.getByRole("button", { name: "Sound On" });
    const soundOff = page.getByRole("button", { name: "Sound Off" });

    await expect(soundOff).toHaveClass(/bg-blue-600/);
    await soundOn.click();
    await expect(soundOn).toHaveClass(/bg-blue-600/);
    await soundOff.click();
    await expect(soundOff).toHaveClass(/bg-blue-600/);

    await page.getByRole("button", { name: "Start" }).click();
    await page.getByRole("button", { name: "Stop" }).click();
    await page.locator("#hours").fill("2");
    await page.locator("#minutes").fill("30");
    await page.locator("#seconds").fill("15");
    await expect(page.locator("#hours")).toHaveValue("2");
    await expect(page.locator("#minutes")).toHaveValue("30");
    await expect(page.locator("#seconds")).toHaveValue("15");
  });
});
