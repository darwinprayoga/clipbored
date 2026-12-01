import { expect, type Page, type ConsoleMessage } from "@playwright/test";

/** Console noise that is expected without a reachable Supabase backend. */
const IGNORED_CONSOLE = [
  /supabase\.co/i,
  /_vercel\/insights/i, // analytics script only exists when hosted on Vercel
  /Failed to load resource/i,
  /WebSocket/i,
  /net::ERR/i,
  /Cloud (get|sync)/i,
  /Error getting session/i,
];

export function trackConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m: ConsoleMessage) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (IGNORED_CONSOLE.some((r) => r.test(text))) return;
    errors.push(text);
  });
  return errors;
}

export async function openApp(page: Page, path = "/") {
  await page.goto(path);
  await expect(appReady(page)).toBeVisible();
}

/** Phones show one tool at a time behind bottom tabs; wide screens show both side by side. */
export const todoTab = (page: Page) => page.getByRole("tab", { name: /to-do/i });
export const clipboardTab = (page: Page) => page.getByRole("tab", { name: /clipboard/i });
export const isSplitView = async (page: Page) => (await page.getByTestId("split-view").count()) > 0;
/** Present in both layouts once the app has loaded. */
export const appReady = (page: Page) => page.getByRole("button", { name: /about clipbored/i });

export async function showTodo(page: Page) {
  if (!(await isSplitView(page))) await todoTab(page).click();
}
export async function showClipboard(page: Page) {
  if (!(await isSplitView(page))) await clipboardTab(page).click();
}

/** Read a key the way the app stores it (plain JSON or legacy URI-encoded). */
export async function readKey(page: Page, key: string) {
  return page.evaluate((k) => {
    const raw = localStorage.getItem(k);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(decodeURIComponent(raw));
    }
  }, key);
}
