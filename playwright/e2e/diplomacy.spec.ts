import { test, expect } from "@playwright/test";
import {
  apiPattern,
  blockExternalAssets,
  jsonRoute,
  setColorInput,
  setEnglish,
  setSession,
} from "../helpers";

const CLAN_ID = 1;

const LEADER = {
  discordtag: "Leader#1234",
  nickname: "Leader",
  discordid: "leader-id",
  clanid: CLAN_ID,
  clanname: "Test Clan",
  leaderid: "leader-id",
};

const createRelationship = (
  id: number,
  name: string,
  typed: number,
  symbol: string,
  flagcolor: string,
) => ({
  id,
  name,
  typed,
  symbol,
  flagcolor,
  leaderid: "other-leader",
});

test.describe("Diplomacy Page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
  });

  test("shows allies, enemies and NAP lists", async ({ page }) => {
    await page.route(apiPattern("users"), (route) => jsonRoute(route, LEADER));
    await page.route(apiPattern(`clans/${CLAN_ID}/relationships`), (route) =>
      jsonRoute(route, [
        createRelationship(1, "Ally Clan", 1, "C1", "#00ff00"),
        createRelationship(2, "War Clan", 2, "C2", "#ff0000"),
        createRelationship(3, "Nap Clan", 0, "C3", "#0000ff"),
      ]),
    );

    await page.goto("/diplomacy");

    await expect(page.getByText("Ally Clan")).toBeVisible();
    await expect(page.getByText("War Clan")).toBeVisible();
    await expect(page.getByText("Nap Clan")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Delete relationship" }),
    ).toHaveCount(3);
  });

  test("creates a new relationship", async ({ page }) => {
    let relationships = [
      createRelationship(1, "Ally Clan", 1, "C1", "#00ff00"),
    ];
    let postParams: URLSearchParams | null = null;

    await page.route(apiPattern("users"), (route) => jsonRoute(route, LEADER));
    await page.route(apiPattern(`clans/${CLAN_ID}/relationships`), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET") {
        return jsonRoute(route, relationships);
      }
      if (request.method() === "POST") {
        postParams = url.searchParams;
        relationships = [
          ...relationships,
          createRelationship(
            4,
            postParams.get("nameotherclan") ?? "",
            Number(postParams.get("typed") ?? 0),
            postParams.get("symbol") ?? "C1",
            postParams.get("clanflag") ?? "#000000",
          ),
        ];
        return jsonRoute(route, { message: "Relationship created" });
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/diplomacy");
    await expect(page.getByText("Ally Clan")).toBeVisible();

    await page.locator("#nameOtherClanInput").fill("New Ally");
    await page.locator("#typedInput").selectOption("1");
    await setColorInput(page, "#flag_color", "#ff0000");
    await page.getByRole("button", { name: "Create a relationship" }).click();

    await expect.poll(() => postParams?.get("nameotherclan")).toBe("New Ally");
    expect(postParams?.get("typed")).toBe("1");
    expect(postParams?.get("symbol")).toBe("C1");
    await expect(page.getByText("New Ally")).toBeVisible();
  });

  test("deletes a relationship", async ({ page }) => {
    let relationships = [
      createRelationship(1, "Ally Clan", 1, "C1", "#00ff00"),
      createRelationship(2, "War Clan", 2, "C2", "#ff0000"),
    ];
    let deletedPath = "";

    await page.route(apiPattern("users"), (route) => jsonRoute(route, LEADER));
    await page.route(apiPattern(`clans/${CLAN_ID}/relationships`), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET") {
        return jsonRoute(route, relationships);
      }
      if (request.method() === "DELETE") {
        deletedPath = url.pathname;
        relationships = relationships.filter(
          (relationship) => !url.pathname.endsWith(`/${relationship.id}`),
        );
        return jsonRoute(route, { message: "Relationship deleted" });
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/diplomacy");
    await expect(page.getByText("Ally Clan")).toBeVisible();

    await page.getByRole("button", { name: "Delete relationship" }).first().click();

    await expect.poll(() => deletedPath).toBe(
      `/clans/${CLAN_ID}/relationships/1`,
    );
    await expect(page.getByText("Ally Clan")).not.toBeVisible();
    await expect(page.getByText("War Clan")).toBeVisible();
  });

  test("shows a message when the user has no clan", async ({ page }) => {
    await page.route(apiPattern("users"), (route) =>
      jsonRoute(route, {
        discordtag: "NoClan#1234",
        nickname: "NoClan",
        discordid: "no-clan-id",
      }),
    );

    await page.goto("/diplomacy");

    const modal = page.getByTestId("modal-message-container");
    await expect(modal).toBeVisible();
    await expect(modal).toContainText(
      "You need to have a clan to access this section",
    );
  });
});
