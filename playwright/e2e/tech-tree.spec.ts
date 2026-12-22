import { test, expect } from "@playwright/test";
import {
  apiPattern,
  blockExternalAssets,
  jsonRoute,
  mockJson,
  setEnglish,
  setSession,
} from "../helpers";

const TECH_ITEMS = [
  { name: "Basic Survival", parent: "Vitamins", level: 1, pointsCost: 1 },
  {
    name: "Advanced Survival",
    parent: "Basic Survival",
    level: 2,
    pointsCost: 2,
  },
  { name: "Equipment Basics", parent: "Equipment", level: 1, pointsCost: 1 },
];

const USER = {
  discordtag: "Leader#1234",
  nickname: "ClanLeader",
  discordid: "leader-discord-id",
  clanid: 1,
  leaderid: "leader-discord-id",
};

test.describe("Tech Tree Page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await mockJson(page, "**/json/tech_min.json", TECH_ITEMS);
  });

  test("shows the selected tree and enforces parent dependencies", async ({
    page,
  }) => {
    await page.goto("/tech/Vitamins");

    const vitaminsTab = page.getByRole("tab", { name: /Vitamins/i });
    await expect(vitaminsTab).toBeVisible({ timeout: 20000 });
    await expect(vitaminsTab).toHaveAttribute("aria-selected", "true");

    const basicNode = page.getByRole("button", { name: "Basic Survival" });
    const advancedNode = page.getByRole("button", { name: "Advanced Survival" });
    await expect(basicNode).toBeVisible();
    await expect(advancedNode).toBeVisible();
    await expect(page.getByRole("button", { name: /Save Tree Data/i })).toHaveCount(0);

    await advancedNode.click();
    await expect(page.locator(".skill-tooltip")).toContainText("Advanced Survival");
    await expect(page.getByRole("button", { name: "Toggle learned" })).toHaveCount(0);

    await basicNode.click();
    await page.getByRole("button", { name: "Toggle learned" }).click();
    await expect(basicNode).toHaveClass(/selected/);

    await advancedNode.click();
    await expect(page.getByRole("button", { name: "Toggle learned" })).toBeVisible();
    await page.getByRole("button", { name: "Toggle learned" }).click();
    await expect(advancedNode).toHaveClass(/selected/);
  });

  test("switches tree tabs and updates the URL", async ({ page }) => {
    await page.goto("/tech/Vitamins");

    await page.getByRole("tab", { name: /Equipment/i }).click();
    await expect(page).toHaveURL(/\/tech\/Equipment$/);
    await expect(page.getByRole("tab", { name: /Equipment/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("button", { name: "Equipment Basics" }),
    ).toBeVisible();
  });

  test("saves and clears the learned tree when logged in", async ({ page }) => {
    await setSession(page, USER.discordid);
    let savedPayload: unknown = null;
    let clearPayload: unknown = null;

    await page.route(apiPattern("users"), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname === "/users") {
        return jsonRoute(route, USER);
      }
      if (url.pathname.endsWith("/tech")) {
        if (request.method() === "PUT") {
          const body = request.postDataJSON();
          if (Array.isArray(body) && body.length === 0) {
            clearPayload = body;
          } else {
            savedPayload = body;
          }
        }
        return jsonRoute(route, {
          discordtag: USER.discordtag,
          Vitamins: [],
          Equipment: [],
          Crafting: [],
          Construction: [],
          Walkers: [],
        });
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/tech/Vitamins");
    await expect(
      page.getByRole("button", { name: "Basic Survival" }),
    ).toBeVisible({ timeout: 20000 });

    const basicNode = page.getByRole("button", { name: "Basic Survival" });
    const advancedNode = page.getByRole("button", { name: "Advanced Survival" });

    await basicNode.click();
    await page.getByRole("button", { name: "Toggle learned" }).click();
    await advancedNode.click();
    await page.getByRole("button", { name: "Toggle learned" }).click();

    const saveRequest = page.waitForRequest(
      (request) =>
        request.url().includes("/tech?tree=Vitamins") &&
        request.method() === "PUT",
    );
    await page.getByRole("button", { name: /Save Tree Data/i }).click();
    await saveRequest;

    expect(savedPayload).toEqual(
      expect.arrayContaining(["Basic Survival", "Advanced Survival"]),
    );
    expect(Array.isArray(savedPayload) && (savedPayload as string[]).length).toBe(2);

    const deleteRequest = page.waitForRequest(
      (request) =>
        request.url().includes("/tech?tree=Vitamins") &&
        request.method() === "PUT",
    );
    await page.getByRole("button", { name: /Delete Tree Data/i }).click();
    await deleteRequest;

    expect(clearPayload).toEqual([]);
  });
});
