import { test as base, expect, chromium, type BrowserContext, type Worker } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EXT = path.resolve(__dirname, "../dist/chrome");
const SHOTS = path.resolve(__dirname, "../../test-results/extension/shots");

const test = base.extend<{ context: BrowserContext; sw: Worker; popupUrl: string }>({
  context: async ({}, use) => {
    if (!fs.existsSync(path.join(EXT, "manifest.json"))) {
      throw new Error("Build the extension first: node extension/build.mjs");
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clipbored-ext-"));
    const context = await chromium.launchPersistentContext(dir, {
      channel: "chromium", // the full browser: extensions do not load in the headless shell
      colorScheme: "dark",
      deviceScaleFactor: 2, // crisp popup screenshots for the store images
      args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
    });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await use(context);
    await context.close();
    fs.rmSync(dir, { recursive: true, force: true });
  },
  sw: async ({ context }, use) => {
    const sw = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    await use(sw);
  },
  popupUrl: async ({ sw }, use) => {
    await use(`chrome-extension://${new URL(sw.url()).host}/popup.html`);
  },
});

// The system clipboard outlives a test, so every test starts with "save on open" off
// and turns it on only where that is the thing under test.
const captureOff = (sw: Worker) =>
  sw.evaluate(() => (globalThis as any).chrome.storage.local.set({ settings: { captureOnOpen: false } }));

test("popup saves the clipboard, lists it, and copies it back", async ({ context, sw, popupUrl }) => {
  await captureOff(sw);
  const page = await context.newPage();
  await page.goto(popupUrl);
  await expect(page.getByText(/nothing here yet/i)).toBeVisible();

  await page.evaluate(() => navigator.clipboard.writeText("https://www.prionation.io"));
  await page.getByRole("button", { name: "Save clipboard" }).click();
  await expect(page.locator("#clip-list li")).toHaveCount(1);
  await expect(page.locator("#clip-list .kind")).toHaveText("link");

  // With the setting on, opening the window again picks up whatever was copied since
  await page.getByText("Settings").click();
  await page.getByRole("checkbox", { name: /save what i copied/i }).check();
  await page.evaluate(() => navigator.clipboard.writeText("Ship v2 on Friday"));
  await page.reload();
  await expect(page.locator("#clip-list li")).toHaveCount(2);
  await expect(page.locator("#clip-list li").first()).toContainText("Ship v2 on Friday");

  // Click a clip to copy it back
  await page.locator("#clip-list li").nth(1).locator(".clip-main").click();
  await expect(page.locator("#toast")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://www.prionation.io");
});

test("secrets are skipped, pins sort first, search filters, delete removes", async ({ context, sw, popupUrl }) => {
  await captureOff(sw);
  const page = await context.newPage();
  await page.goto(popupUrl);
  for (const [i, text] of ["first note", "second note"].entries()) {
    await page.evaluate((v) => navigator.clipboard.writeText(v), text);
    await page.getByRole("button", { name: "Save clipboard" }).click();
    await expect(page.locator("#clip-list li")).toHaveCount(i + 1); // the read is async: let it land
  }
  await page.evaluate(() => navigator.clipboard.writeText("ghp_abcdefghijklmnopqrstuvwxyz0123"));
  await page.getByRole("button", { name: "Save clipboard" }).click();
  await expect(page.locator("#toast")).toContainText(/password or key/i);
  await expect(page.locator("#clip-list li")).toHaveCount(2);

  await page.locator("#clip-list li", { hasText: "first note" }).getByRole("button", { name: "Pin" }).click();
  await expect(page.locator("#clip-list li").first()).toContainText("first note");

  await page.getByRole("searchbox", { name: "Search clips" }).fill("second");
  await expect(page.locator("#clip-list li")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search clips" }).fill("");

  await page.locator("#clip-list li", { hasText: "second note" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.locator("#clip-list li")).toHaveCount(1);
});

test("tasks: add, tick, turn a clip into a task", async ({ context, sw, popupUrl }) => {
  await captureOff(sw);
  const page = await context.newPage();
  await page.goto(popupUrl);
  await page.evaluate(() => navigator.clipboard.writeText("Send the invoice"));
  await page.getByRole("button", { name: "Save clipboard" }).click();
  await page.getByRole("button", { name: "Make it a task" }).click();

  await page.getByRole("tab", { name: /tasks/i }).click();
  await page.getByRole("textbox", { name: "Add a task" }).fill("Call Evan tomorrow");
  await page.keyboard.press("Enter");
  await expect(page.locator("#task-list li")).toHaveCount(2);
  await expect(page.locator("#task-count")).toHaveText("2");

  await page.locator("#task-list li", { hasText: "Call Evan" }).getByRole("checkbox").check();
  await expect(page.locator("#task-count")).toHaveText("1");
  // done tasks sink below open ones
  await expect(page.locator("#task-list li").last()).toContainText("Call Evan");
});

test("right-click saves reach storage and an open popup", async ({ context, sw, popupUrl }) => {
  await captureOff(sw);
  const page = await context.newPage();
  await page.goto(popupUrl);
  // The menu itself cannot be clicked from a test: call what its handler calls.
  const status = await sw.evaluate(() => (globalThis as any).saveClip("Selected text from a page", "https://example.com/a"));
  expect(status).toBe("added");
  await expect(page.locator("#clip-list li")).toContainText("Selected text from a page");
  await expect(page.locator("#clip-list li")).toContainText("example.com");

  await sw.evaluate(() => (globalThis as any).saveTask("Task from a selection"));
  await page.getByRole("tab", { name: /tasks/i }).click();
  await expect(page.locator("#task-list li")).toContainText("Task from a selection");
});

test("send to app opens the web app's launch URL", async ({ context, sw, popupUrl }) => {
  await captureOff(sw);
  const page = await context.newPage();
  await page.goto(popupUrl);
  await page.evaluate(() => navigator.clipboard.writeText("a & b"));
  await page.getByRole("button", { name: "Save clipboard" }).click();
  await context.route("https://clip.prionation.io/**", (route) => route.fulfill({ body: "ok" }));
  const [opened] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("button", { name: "Send to the Clipbored app" }).click(),
  ]);
  const url = new URL(opened.url());
  expect(url.origin).toBe("https://clip.prionation.io");
  expect(url.searchParams.get("text")).toBe("a & b");
});

test("store screenshots of the popup", async ({ context, sw, popupUrl }) => {
  const now = Date.now();
  const HOUR = 3_600_000;
  await sw.evaluate(
    ([clips, tasks]) => (globalThis as any).chrome.storage.local.set({ clips, tasks, settings: { captureOnOpen: false } }),
    [
      [
        { id: "1", content: "https://www.prionation.io", ts: now - 0.1 * HOUR, pinned: true, source: "" },
        { id: "2", content: "Ship v2 on Friday. Send the invoice after the demo.", ts: now - 0.3 * HOUR, pinned: false, source: "https://mail.example.com" },
        { id: "3", content: "#5865F2", ts: now - 0.8 * HOUR, pinned: false, source: "" },
        { id: "4", content: "consult@prionation.io", ts: now - 2 * HOUR, pinned: false, source: "" },
        { id: "5", content: "Meeting notes: move the launch to Thursday", ts: now - 5 * HOUR, pinned: false, source: "https://docs.example.com" },
        { id: "6", content: "Order #48213 - arriving Tuesday", ts: now - 26 * HOUR, pinned: false, source: "" },
      ],
      [
        { id: "t1", text: "Send the invoice", done: false, ts: now - 1 },
        { id: "t2", text: "Call Evan about the launch", done: false, ts: now - 2 },
        { id: "t3", text: "Review the pull request", done: false, ts: now - 3 },
        { id: "t4", text: "Write the changelog", done: true, ts: now - 4 },
      ],
    ] as const,
  );
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const scheme of ["dark", "light"] as const) {
    const page = await context.newPage();
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 380, height: 560 });
    await page.goto(popupUrl);
    await page.getByRole("tab", { name: /clips/i }).click();
    await expect(page.locator("#clip-list li")).toHaveCount(6);
    await page.screenshot({ path: path.join(SHOTS, `popup-clips-${scheme}.png`) });
    await page.getByRole("tab", { name: /tasks/i }).click();
    await page.locator("#task-input").blur();
    await page.screenshot({ path: path.join(SHOTS, `popup-tasks-${scheme}.png`) });
    await page.close();
  }
});
