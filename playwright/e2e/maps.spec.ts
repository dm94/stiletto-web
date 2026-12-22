import { test, expect, type Route } from "@playwright/test";
import {
  apiPattern,
  blockExternalAssets,
  jsonRoute,
  mockJson,
  setEnglish,
  setSession,
} from "../helpers";

const MAP_NAMES = [
  { idMap: 1, name: "Canyon", type: "Canyon", image: "/img/icon-01.png" },
];

const MARKERS = [{ name: "Aloe Vera" }, { name: "Wood" }];

const OWNER = {
  discordid: "owner-id",
  discordtag: "Owner#1234",
  nickname: "Owner",
};

const MAP_INFO = {
  mapid: 42,
  typemap: "Canyon",
  discordid: "owner-id",
  name: "Shared Map",
  dateofburning: "2030-01-01",
  pass: "secret",
  allowedit: true,
  discordTag: "Owner#1234",
};

const RESOURCES = [
  {
    resourceid: 101,
    mapid: 42,
    resourcetype: "Aloe Vera",
    quality: 0,
    x: 10,
    y: 20,
    token: "resource-token",
    typemap: "Canyon",
  },
];

const sharedMapHandler = (route: Route) => {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname;
  if (request.method() === "GET" && path === "/maps/42") {
    return jsonRoute(route, MAP_INFO);
  }
  if (request.method() === "GET" && path === "/maps/42/resources") {
    return jsonRoute(route, RESOURCES);
  }
  return jsonRoute(route, {}, 404);
};

test.describe("Public map page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await mockJson(page, "**/json/maps.min.json", MAP_NAMES);
    await mockJson(page, "**/json/markers.min.json", MARKERS);
  });

  test("opens an existing map from the form", async ({ page }) => {
    await page.route(apiPattern("maps"), sharedMapHandler);
    await page.goto("/map");

    await page.locator("#map_id").fill("42");
    await page.locator("#map_pass").fill("secret");
    await page.getByRole("button", { name: "Open the map" }).click();

    await expect(page.locator("#map")).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("Aloe Vera").first()).toBeVisible();
  });

  test("creates a map and shows its share link", async ({ page }) => {
    let postParams: URLSearchParams | null = null;
    await page.route(apiPattern("maps"), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname === "/maps" && request.method() === "POST") {
        postParams = url.searchParams;
        return jsonRoute(route, {
          Success: "ok",
          IdMap: 42,
          PassMap: "secret",
        });
      }
      return sharedMapHandler(route);
    });

    await page.goto("/map");
    await page.locator("#map_name").fill("My Map");
    await page.locator("#map_date").fill("5");
    await page.getByRole("button", { name: "Create new map" }).click();

    await expect.poll(() => postParams?.get("mapname")).toBe("My Map");
    expect(postParams?.get("maptype")).toBe("Canyon");
    expect(postParams?.get("mapdate")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText("Map created")).toBeVisible();
    await expect(page.locator("input[disabled]").first()).toHaveValue(
      /\/map\/42\?pass=secret/,
    );
  });

  test("opens a map shared with an id and pass in the URL", async ({ page }) => {
    await page.route(apiPattern("maps"), sharedMapHandler);
    await page.goto("/map/42?pass=secret");

    await expect(page.locator("#map")).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("Aloe Vera").first()).toBeVisible();
  });

  test("shows an error when a shared link has no pass", async ({ page }) => {
    await page.goto("/map/42");

    const modal = page.getByTestId("modal-message-container");
    await expect(modal).toBeVisible({ timeout: 20000 });
    await modal.getByRole("button", { name: "OK" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("Clan maps page", () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalAssets(page);
    await setEnglish(page);
    await setSession(page, OWNER.discordid);
    await mockJson(page, "**/json/maps.min.json", MAP_NAMES);
    await mockJson(page, "**/json/markers.min.json", MARKERS);
    await page.route(apiPattern("users"), (route) => jsonRoute(route, OWNER));
  });

  test("creates and deletes a clan map", async ({ page }) => {
    let clanMaps = [
      {
        ...MAP_INFO,
        mapid: 5,
        name: "Clan Map",
        pass: "pass123",
      },
    ];
    let postParams: URLSearchParams | null = null;
    let deletedPath = "";

    await page.route(apiPattern("maps"), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      if (path === "/maps" && request.method() === "GET") {
        return jsonRoute(route, clanMaps);
      }
      if (path === "/maps" && request.method() === "POST") {
        postParams = url.searchParams;
        const created = {
          ...MAP_INFO,
          mapid: 6,
          name: postParams.get("mapname") ?? "Created Map",
          typemap: postParams.get("maptype") ?? "Canyon",
          dateofburning: postParams.get("mapdate") ?? "2030-01-01",
          pass: "newpass",
        };
        clanMaps = [...clanMaps, created];
        return jsonRoute(route, {
          Success: "ok",
          IdMap: 6,
          PassMap: "newpass",
        });
      }
      if (path === "/maps/5" && request.method() === "DELETE") {
        deletedPath = path;
        clanMaps = clanMaps.filter((map) => map.mapid !== 5);
        return jsonRoute(route, { message: "Map deleted" });
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/maps");

    await expect(
      page.getByRole("heading", { level: 5, name: /Clan Map/ }),
    ).toBeVisible({ timeout: 20000 });
    await expect(
      page.getByRole("button", { name: "Delete map" }),
    ).toBeVisible();

    await page.locator("#map_name").fill("Created Map");
    await page.locator("#map_date").fill("3");
    await page.getByRole("button", { name: "Create new map" }).click();

    await expect.poll(() => postParams?.get("mapname")).toBe("Created Map");
    expect(postParams?.get("maptype")).toBe("Canyon");
    await expect(
      page.getByRole("heading", { level: 5, name: /Created Map/ }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Delete map" }).first().click();
    await expect(page.getByText("Are you sure?")).toBeVisible();
    await page.getByRole("button", { name: "Delete", exact: true }).click();

    await expect.poll(() => deletedPath).toBe("/maps/5");
    await expect(
      page.getByRole("heading", { level: 5, name: /Clan Map/ }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { level: 5, name: /Created Map/ }),
    ).toBeVisible();
  });

  test("opens a clan map detail and returns to the map list", async ({ page }) => {
    await page.route(apiPattern("maps"), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET" && url.pathname === "/maps") {
        return jsonRoute(route, []);
      }
      if (
        request.method() === "GET" &&
        url.pathname === "/maps/5/mapinfo"
      ) {
        return jsonRoute(route, {
          ...MAP_INFO,
          mapid: 5,
        });
      }
      if (
        request.method() === "GET" &&
        url.pathname === "/maps/5/resources"
      ) {
        return jsonRoute(route, [{ ...RESOURCES[0], mapid: 5 }]);
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/maps/5");

    await expect(page.locator("#map")).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("Aloe Vera").first()).toBeVisible();

    await page
      .getByRole("button", { name: "Return to map list" })
      .click();
    await expect(page).toHaveURL(/\/maps$/);
    await expect(page.getByText("No maps found")).toBeVisible();
  });

  test("shows an API error on a missing map detail", async ({ page }) => {
    await page.route(apiPattern("maps"), async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === "GET" && url.pathname === "/maps") {
        return jsonRoute(route, []);
      }
      if (
        request.method() === "GET" &&
        url.pathname === "/maps/999/mapinfo"
      ) {
        return jsonRoute(route, { error: "Not found" }, 500);
      }
      return jsonRoute(route, {}, 404);
    });

    await page.goto("/maps/999");

    const modal = page.getByTestId("modal-message-container");
    await expect(modal).toBeVisible({ timeout: 20000 });
    await expect(modal).toContainText("Error when connecting to the API");
    await modal.getByRole("button", { name: "OK" }).click();
    await expect(page).toHaveURL(/\/maps$/);
  });
});
