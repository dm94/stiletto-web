import { expect, test } from "@playwright/test";

test.describe("Static wiki", () => {
  test.use({ javaScriptEnabled: false });
  test("Shows unresolved references without linking to missing pages", async ({
    page,
  }) => {
    await page.goto("/item/purified_water");
    await expect(
      page.getByText("Toxic Water", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.locator("a").filter({ hasText: "Toxic Water" }),
    ).toHaveCount(0);
    await page.goto("/creature/easy_rupu_t1");
    await expect(page.getByText("Rupu Hero", { exact: true })).toBeVisible();
    await expect(
      page.locator("a").filter({ hasText: "Rupu Hero" }),
    ).toHaveCount(0);
  });
  for (const prefix of ["", "/es"]) {
    for (const route of [
      "/wiki",
      "/item/apple",
      "/creature/koa",
      "/item/cement_floor_~2f_roof",
    ]) {
      const url = prefix + route;
      test(url, async ({ page }) => {
        await page.goto(url);
        await expect(page.locator("html")).toHaveAttribute(
          "lang",
          prefix ? "es" : "en",
        );
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const canonical = await page
          .locator('link[rel="canonical"]')
          .getAttribute("href");
        expect(new URL(canonical!).pathname).toBe(url);
        await expect(page.locator("link[hreflang]")).toHaveCount(3);
        expect(
          JSON.parse(
            await page
              .locator('script[type="application/ld+json"]')
              .innerText(),
          ),
        ).toBeTruthy();
        if (route === "/wiki")
          await expect(page.getByRole("searchbox")).toBeVisible();
        if (route === "/item/apple")
          await expect(page.getByText(/Crisp and delicious/)).toBeVisible();
      });
    }
  }
});

test("Hydrates the original Spanish item and navigates to a rarity", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/locales/**", async (route) => {
    await page.evaluate(() =>
      Reflect.set(window, "originalHeading", document.querySelector("h1")),
    );
    await route.continue();
  });
  await page.goto("/es/item/fiber");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "originalHeading") === document.querySelector("h1"),
    ),
  ).toBe(true);
  await expect(page.locator("link[hreflang]")).toHaveCount(3);
  await page.getByTestId("rarity-button-epic").click();
  await expect(page).toHaveURL(/\/es\/item\/fiber\/epic$/);
  await expect(page.getByTestId("rarity-button-epic")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});

test("Honors filters on a direct wiki request", async ({ page }) => {
  await page.goto("/es/wiki?s=apple&type=items");
  await expect(
    page.getByTestId("wiki-search").getByRole("searchbox"),
  ).toHaveValue("apple");
});

test("Client navigation drops the previous creature's unresolved references", async ({
  page,
}) => {
  await page.route("**/json/creatures_min.json", async (route) => {
    await route.fulfill({
      json: [{ name: "Rupu Scavenger" }, { name: "Rupu Hero" }],
    });
  });
  await page.route("**/json/creatures/rupu_scavenger.json", async (route) => {
    await route.fulfill({
      json: { name: "Rupu Scavenger", related: ["Rupu Hero"] },
    });
  });
  await page.goto("/es/creature/easy_rupu_t1");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.locator('a[href="/es/creature/rupu_hero"]')).toHaveCount(0);
  await page.locator('a[href="/es/creature/rupu_scavenger"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Rupu Scavenger",
  );
  await expect(page.locator('a[href="/es/creature/rupu_hero"]')).toBeVisible();
});

test("Ignores an item catalog cached by an older deployment", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("allItems", "[]");
    localStorage.setItem("allItems-lastCheck", String(Date.now()));
  });
  await page.goto("/wiki?s=apple&type=items");
  await expect(page.getByTestId("wiki-content-area").locator('a[href="/item/apple"]')).toBeVisible();
});

test("Updates comments when Giscus consent changes on an open page", async ({ page }) => {
  await page.route("https://giscus.app/**", route => route.abort());
  await page.addInitScript(() => localStorage.setItem("giscus","true"));
  await page.goto("/item/apple");
  const button = (name:string) => page.getByRole("button",{name,exact:true});
  await button("Accept Necessary").click();
  const comments = page.getByText("Comments",{exact:true});
  await expect(comments).toHaveCount(0);
  await button("Cookie Preferences").click();
  await button("Accept All").click();
  await expect(comments).toBeVisible();
  await button("Cookie Preferences").click();
  await page.getByRole("button",{name:/Functionality/}).click();
  await page.getByText("Giscus Comments",{exact:true}).click();
  await button("Save Preferences").click();
  await expect(comments).toHaveCount(0);
});
