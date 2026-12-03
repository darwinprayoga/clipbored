import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openApp, trackConsoleErrors } from "./helpers";
import { installMockSupabase, makeUser, MockDb } from "./mock-supabase";

// Landing pages, the launch URL the browser extension uses, and the Google Play build.

for (const [path, heading, lang] of [
  ["/about", /clipboard history and a to-do list in one app/i, "en"],
  ["/id", /riwayat clipboard dan to-do list/i, "id"],
  ["/online-clipboard", /an online clipboard that remembers/i, "en"],
] as const) {
  test(`landing ${path}: content, links and structured data`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.locator(".ld")).toHaveAttribute("lang", lang);

    // the main button opens the app
    const cta = page.locator(".ld-dome .ld-cta");
    await expect(cta).toHaveAttribute("href", /^\/\?utm_source=landing/);

    // FAQ and app structured data are in the HTML
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = ld.map((t) => JSON.parse(t)["@type"]);
    expect(types).toEqual(expect.arrayContaining(["SoftwareApplication", "FAQPage"]));

    // the PRIONATION.io watermark is there
    await expect(page.locator(".ld-mark").getByRole("link", { name: "PRIONATION.io" })).toHaveAttribute("href", "https://www.prionation.io");

    // no sideways scrolling
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("landing: sections reveal on scroll and the questions open", async ({ page }) => {
  await page.goto("/about");
  const card = page.locator(".ld-card").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-in", "true");
  const question = page.locator(".ld-faq details").nth(1);
  await question.locator("summary").click();
  await expect(question.locator("p")).toBeVisible();
});

test("landing: no serious accessibility violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
});

test.describe("landing language", () => {
  test("an Indonesian device lands on /id; the switch to English sticks", async ({ browser }) => {
    const context = await browser.newContext({ locale: "id-ID" });
    const page = await context.newPage();
    await page.goto("/about");
    await expect(page).toHaveURL(/\/id$/);
    await expect(page.getByRole("heading", { level: 1, name: /riwayat clipboard/i })).toBeVisible();

    await page.getByRole("link", { name: "English" }).first().click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("heading", { level: 1, name: /clipboard history/i })).toBeVisible();
    // the choice is remembered: no redirect on the next visit
    await page.goto("/about");
    await expect(page).toHaveURL(/\/about$/);
    await context.close();
  });

  test("other devices get English, and can switch to Indonesian", async ({ browser }) => {
    const context = await browser.newContext({ locale: "fr-FR" });
    const page = await context.newPage();
    await page.goto("/about");
    await expect(page).toHaveURL(/\/about$/);
    await page.getByRole("link", { name: "Bahasa Indonesia" }).first().click();
    await expect(page).toHaveURL(/\/id$/);
    await expect(page.getByRole("link", { name: "Bahasa Indonesia" }).first()).toHaveAttribute("aria-current", "true");
    await context.close();
  });
});

test("sitemap lists the landing pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/about", "/id", "/online-clipboard"]) expect(xml).toContain(`${path}</loc>`);
});

test("launch URL from the extension opens a new task with its name filled in", async ({ page }) => {
  await openApp(page, "/?utm_source=extension&action=new-task&text=Send%20the%20invoice");
  await expect(page.getByPlaceholder(/enter task name/i)).toHaveValue("Send the invoice");
  await expect(page).toHaveURL(/\/$/);
});

test("Google Play build shows no upgrade request to a signed-in user", async ({ browser }) => {
  const user = makeUser("pia@example.com", "Pia Play");
  const db = new MockDb().addUser(user);
  const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block" });
  await installMockSupabase(context, db, user);
  // what lib/store-build.ts remembers after a launch from the Play app
  await context.addInitScript(() => localStorage.setItem("playStoreApp", "1"));
  const page = await context.newPage();
  await page.goto("/");
  await expect(async () => {
    if ((await page.getByRole("tab", { name: /data storage/i }).count()) === 0) {
      await page.getByTestId("profile-trigger").click();
    }
    await expect(page.getByRole("tab", { name: /data storage/i })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("tab", { name: /data storage/i }).click();

  await expect(page.getByTestId("premium-play-notice")).toBeVisible();
  await expect(page.getByTestId("premium-play-notice")).toContainText(/cannot be bought in this app/i);
  await expect(page.getByTestId("upgrade-button")).toHaveCount(0);
  await context.close();
});
