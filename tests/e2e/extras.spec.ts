import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser } from "@playwright/test";
import { openApp, readKey, todoTab } from "./helpers";
import { installMockSupabase, makeUser, MockDb, type MockUser } from "./mock-supabase";

async function premiumPage(browser: Browser, db: MockDb, user: MockUser) {
  const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block" });
  await installMockSupabase(context, db, user);
  const page = await context.newPage();
  return { context, page };
}

const addTodo = async (page: import("@playwright/test").Page, text: string) => {
  // (a toast can overlay the tab bar on a phone, so only click when needed)
  if ((await todoTab(page).getAttribute("data-state")) !== "active") await todoTab(page).click();
  const input = page.getByPlaceholder(/enter task name/i);
  const addBtn = page.getByRole("button", { name: /^add task$/i });
  await expect(input.or(addBtn).first()).toBeVisible();
  if (!(await input.isVisible())) await addBtn.click();
  await input.fill(text);
  await input.press("Enter");
};

test.describe("offline", () => {
  test("the app opens offline after one online visit @chromium-only", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "service worker offline check runs on Chromium");
    await openApp(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // the worker must control the page before we cut the network
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await addTodo(page, "written before going offline");

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("tab", { name: /clipboard/i })).toBeVisible();
    await todoTab(page).click();
    await expect(page.getByText("written before going offline")).toBeVisible();
    await context.setOffline(false);
  });
});

test.describe("cloud sync (premium)", () => {
  test("todos mirror to the cloud, appear on a second device, and offline edits are queued", async ({ browser }) => {
    test.setTimeout(120_000);
    const zed = makeUser("zed@example.com", "Zed");
    const db = new MockDb().addUser(zed, { has_premium: true, storage_type: "cloud" });

    const a = await premiumPage(browser, db, zed);
    await a.page.goto("/");
    await expect(a.page.getByRole("tab", { name: /clipboard/i })).toBeVisible();
    await addTodo(a.page, "synced task one");
    await expect.poll(() => db.tables.todos.map((t) => t.text)).toContain("synced task one");
    expect(db.tables.todos[0].uid).toBe(zed.id);

    // second device sees it
    const b = await premiumPage(browser, db, zed);
    await b.page.goto("/");
    await todoTab(b.page).click();
    await expect(b.page.getByText("synced task one")).toBeVisible();

    // offline: the edit stays on the device and is queued, then flushed when back online
    db.offline = true;
    await addTodo(a.page, "written while offline");
    await expect(a.page.getByText("written while offline")).toBeVisible();
    await a.page.waitForTimeout(1500);
    expect(db.tables.todos.map((t) => t.text)).not.toContain("written while offline");
    expect(await readKey(a.page, "cloudOutbox")).toBeTruthy();

    db.offline = false;
    await a.page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect.poll(() => db.tables.todos.map((t) => t.text), { timeout: 40_000 }).toContain("written while offline");
    expect(await readKey(a.page, "cloudOutbox")).toBeNull();

    // the queued edit also survives a reload while offline
    db.offline = true;
    await addTodo(a.page, "queued across reload");
    await a.page.waitForTimeout(800);
    await a.page.reload();
    db.offline = false;
    await expect.poll(() => db.tables.todos.map((t) => t.text), { timeout: 40_000 }).toContain("queued across reload");

    await a.context.close();
    await b.context.close();
  });

  test("an unreachable backend never wipes the local copy", async ({ browser }) => {
    const yan = makeUser("yan@example.com", "Yan");
    const db = new MockDb().addUser(yan, { has_premium: true, storage_type: "cloud" });
    const a = await premiumPage(browser, db, yan);
    await a.page.goto("/");
    await addTodo(a.page, "keep me");
    await expect.poll(() => db.tables.todos.map((t) => t.text)).toContain("keep me");

    db.offline = true;
    await a.page.reload();
    await todoTab(a.page).click();
    await expect(a.page.getByText("keep me")).toBeVisible();
    expect((await readKey(a.page, "todos"))?.some((t: any) => t.text === "keep me")).toBe(true);
    await a.context.close();
  });

  test("a todo deleted on another device is removed here, not resurrected", async ({ browser }) => {
    const xia = makeUser("xia@example.com", "Xia");
    const db = new MockDb().addUser(xia, { has_premium: true, storage_type: "cloud" });
    const a = await premiumPage(browser, db, xia);
    await a.page.goto("/");
    await addTodo(a.page, "doomed task");
    await expect.poll(() => db.tables.todos.map((t) => t.text)).toContain("doomed task");
    // simulate deletion on another device, then a fresh sync on reload
    db.tables.todos.splice(0, db.tables.todos.length, ...db.tables.todos.filter((t) => t.text !== "doomed task"));
    await a.page.reload();
    await todoTab(a.page).click();
    await expect(a.page.getByText("doomed task")).toHaveCount(0);
    expect(db.tables.todos.map((t) => t.text)).not.toContain("doomed task");
    await a.context.close();
  });
});

test.describe("settings", () => {
  test("language switch updates the page language and survives reload", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    await page.getByRole("tab", { name: /language/i }).click();
    await page.getByText("Bahasa Indonesia").first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
  });

  test("a chosen theme is kept after reload", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    const themes = page.getByRole("button", { pressed: false });
    const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--main-color"));
    const candidate = themes.filter({ hasText: /dino|beach|forest|ocean|midnight|sunset|dracula/i }).first();
    await candidate.click();
    const after = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--main-color"));
    expect(after).not.toBe("");
    await page.reload();
    const afterReload = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--main-color"));
    expect(afterReload).toBe(after);
    void before;
  });
});

test.describe("backup", () => {
  test("export then import-replace restores todos and clipboard", async ({ page }) => {
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("backup me");
    await addTodo(page, "backup task");

    await page.getByTestId("profile-trigger").click();
    await page.getByRole("tab", { name: /data storage/i }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /^export data$/i }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^clipbored-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const file = await download.path();
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(parsed.version).toBe(1);
    expect(JSON.stringify(parsed.data)).toContain("backup task");
    expect(JSON.stringify(parsed.data)).not.toContain("cloudOutbox");

    // wipe, then restore
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId("profile-trigger").click();
    await page.getByRole("tab", { name: /data storage/i }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: /import & replace/i }).click(),
    ]);
    await chooser.setFiles(file);
    await expect(page.getByText(/import(ed)? (done|complete|successful)|imported/i).first()).toBeVisible();
    await page.waitForLoadState("load");
    await expect(page.getByRole("tab", { name: /clipboard/i })).toBeVisible();
    await page.getByRole("tab", { name: /clipboard/i }).click();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("backup me");
    await todoTab(page).click();
    await expect(page.getByText("backup task")).toBeVisible();
  });

  test("a malformed backup is rejected without touching existing data", async ({ page }) => {
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("still here");
    await page.getByTestId("profile-trigger").click();
    await page.getByRole("tab", { name: /data storage/i }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: /import & merge/i }).click(),
    ]);
    await chooser.setFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"version":99,"data":"nope"}'),
    });
    await expect(page.getByText(/import failed/i).first()).toBeVisible();
    expect(await readKey(page, "clipboardText")).toBe("still here");
  });
});

test.describe("accessibility", () => {
  const scan = async (page: import("@playwright/test").Page, label: string) => {
    const results = await new AxeBuilder({ page }).exclude("pwa-install").withTags(["wcag2a", "wcag2aa"]).analyze();
    const bad = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(
      bad.map((v) => `${label}: ${v.id} (${v.impact}) x${v.nodes.length} e.g. ${v.nodes[0]?.target?.join(" ")}`),
    ).toEqual([]);
  };

  test("main screen has no serious violations", async ({ page }) => {
    await openApp(page);
    await scan(page, "clipboard");
    await todoTab(page).click();
    await scan(page, "todo");
  });

  test("drawers have no serious violations", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    await scan(page, "settings");
    await page.keyboard.press("Escape");
    await page.getByTestId("profile-trigger").click();
    await scan(page, "profile");
  });
});
