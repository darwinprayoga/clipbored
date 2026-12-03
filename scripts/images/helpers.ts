import { type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** Shared by the image generators in this folder (generate.gen.ts, store.gen.ts). */
export const ROOT = path.resolve(__dirname, "../..");
export const PUBLIC = path.join(ROOT, "public");
export const OUT = path.join(ROOT, "marketing");
export const SHOTS = path.join(ROOT, "test-results/images/shots");

const HOUR = 3_600_000;

/** Demo content: believable, and it exercises clip types, tags, pins and due dates. */
export const seed = (theme: string, opts: { history?: boolean; tab?: "clipboard" | "todo"; fewTodos?: boolean; view?: "both" | "clipboard" | "todo" } = {}) => {
  const now = Date.now();
  const at = (days: number, h: number, m = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  const todo = (id: string, text: string, description: string, priority: string, deadline: number, completed = false) => ({
    id, text, description, priority, deadline, completed, archived: false, createdAt: now - Number(id) * 1000,
  });
  return {
    hasSeeded: { clipboard: true, todos: true },
    currentTheme: { name: theme },
    activeTab: opts.tab ?? "clipboard",
    desktopView: opts.view ?? "both",
    clipboardEditMode: false,
    clipboardShowHistory: !!opts.history,
    clipboardText: "Launch checklist\n\n- Send the invoice after the demo\n- Share the staging link with the team\n- Post the changelog\n\nBrand red #F03A17",
    clipboardHistory: [
      { id: "h1", content: "https://www.prionation.io", timestamp: now - 0.2 * HOUR, type: "text", pinned: true, tags: ["links"] },
      { id: "h2", content: "#F03A17", timestamp: now - 0.6 * HOUR, type: "text", tags: ["brand"] },
      { id: "h3", content: "Ship v2 on Friday. Send the invoice after demo.", timestamp: now - 1.5 * HOUR, type: "text", tags: ["work"] },
      { id: "h4", content: "consult@prionation.io", timestamp: now - 3 * HOUR, type: "text" },
      { id: "h5", content: "Meeting notes: move the launch to Thursday", timestamp: now - 5 * HOUR, type: "text", tags: ["work"] },
      { id: "h6", content: "Order #48213 - arriving Tuesday", timestamp: now - 26 * HOUR, type: "text" },
      { id: "h7", content: "rgb(255, 204, 0)", timestamp: now - 30 * HOUR, type: "text", tags: ["brand"] },
    ],
    todos: [
      todo("1", "Send the invoice", "After the demo", "1", now + 2 * HOUR),
      todo("2", "Call Evan about the launch", "", "2", at(1, 16)),
      todo("3", "Review the pull request", "Sync and offline queue", "3", at(1, 10)),
      todo("4", "Renew the domain", "", "-", at(6, 9)),
      todo("5", "Write the changelog", "", "-", 0, true),
      todo("6", "Book the team dinner", "Table for six", "-", 0, true),
    ].slice(0, opts.fewTodos ? 3 : 6),
    todoActiveTab: "active",
    todoIsAdding: false,
    remindersEnabled: false,
  };
};

export async function capture(
  browser: Browser,
  file: string,
  o: {
    theme: string;
    width: number;
    height: number;
    scale: number;
    history?: boolean;
    tab?: "clipboard" | "todo";
    quickAdd?: string;
    palette?: string;
    fewTodos?: boolean;
    /** wide screens: both panes or one of them */
    view?: "both" | "clipboard" | "todo";
    /** light or dark surroundings for themes that follow the system */
    scheme?: "light" | "dark";
    /** screenshot only the open command palette */
    paletteOnly?: boolean;
  },
) {
  const context = await browser.newContext({
    viewport: { width: o.width, height: o.height },
    deviceScaleFactor: o.scale,
    isMobile: o.width < 700,
    hasTouch: o.width < 700,
    colorScheme: o.scheme ?? "dark",
    serviceWorkers: "block",
    baseURL: "http://localhost:3100",
  });
  const page = await context.newPage();
  await page.addInitScript((data) => {
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v));
  }, seed(o.theme, o));
  await page.goto("/");
  await page.getByRole("button", { name: /about clipbored/i }).waitFor();
  await page.waitForFunction((name) => {
    try {
      return JSON.parse(localStorage.getItem("themeVars") ?? "null")?.["--main-color"] !== undefined && document.title.length > 0 && !!name;
    } catch {
      return false;
    }
  }, o.theme);
  // the install button depends on the browser: keep it out of marketing shots
  await page.addStyleTag({ content: '[aria-label="Install Clipbored App"]{display:none!important}' });
  if (o.quickAdd) {
    await page.getByRole("button", { name: /^add task$/i }).click();
    await page.getByPlaceholder(/enter task name/i).fill(o.quickAdd);
  }
  if (o.palette !== undefined) {
    await page.getByTestId("palette-trigger").click();
    await page.keyboard.type(o.palette);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (o.quickAdd) await page.evaluate(() => window.scrollTo(0, 0));
  if (o.paletteOnly) await page.getByTestId("command-palette").screenshot({ path: file });
  else await page.screenshot({ path: file });
  await context.close();
}

export const dataUri = (file: string) => {
  const ext = path.extname(file).slice(1);
  const mime = ext === "svg" ? "image/svg+xml" : `image/${ext}`;
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
};

/** Render an HTML composition on a page that already has the app's fonts. */
export async function compose(page: Page, file: string, width: number, height: number, scale: number, html: string) {
  const context = await page.context().browser()!.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    serviceWorkers: "block",
    baseURL: "http://localhost:3100",
  });
  const p = await context.newPage();
  await p.goto("/privacy");
  await p.evaluate((markup) => {
    document.body.innerHTML = markup;
    document.body.style.margin = "0";
  }, html);
  await p.evaluate(async () => {
    const root = getComputedStyle(document.documentElement);
    const brand = root.getPropertyValue("--font-brand").trim();
    const pixel = root.getPropertyValue("--font-pixel-title").trim();
    await Promise.all(
      [`800 20px ${brand}`, `600 20px ${brand}`, `500 20px ${brand}`, `400 10px ${pixel}`].map((f) =>
        document.fonts.load(f, "Clipboard []").catch(() => []),
      ),
    );
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: file, clip: { x: 0, y: 0, width, height } });
  await context.close();
}

// The composed images share the landing page's night forest: its star and pine
// tiles are read from the landing stylesheet so the two never drift apart.
const landingCss = fs.readFileSync(path.join(ROOT, "components/marketing/landing.css"), "utf8");
const tile = (selector: string) => {
  const at = landingCss.indexOf(selector);
  const found = at < 0 ? null : /url\("data:image\/svg\+xml,[^"]+"\)/.exec(landingCss.slice(at));
  if (!found) throw new Error(`No image tile found for ${selector} in landing.css`);
  return found[0];
};
const STARS = tile(".ld-hero-sky {");
const PINES = tile(".ld-hero-trees {");

export const BASE_CSS = `
  *{box-sizing:border-box;margin:0;padding:0}
  .stage{position:relative;isolation:isolate;overflow:hidden;background-color:#120c09;color:#fff;font-family:var(--font-brand),system-ui,sans-serif;
    background-image:${STARS},radial-gradient(60% 70% at 78% 40%,rgba(240,58,23,.26),transparent 70%),radial-gradient(40% 50% at 8% 100%,rgba(235,163,0,.12),transparent 70%),
      linear-gradient(to bottom,#0a0705 0%,#1d100a 48%,#3a1c0f 82%,#140c08 100%);
    background-size:288px 144px,auto,auto,auto}
  .stage::before{content:"";position:absolute;z-index:-1;inset:auto 0 0 0;height:46%;background:${PINES} 0 100%/auto 100% repeat-x}
  .pixel{font-family:var(--font-pixel-title),monospace;text-transform:uppercase;letter-spacing:.08em}
  .chip{display:inline-flex;align-items:center;gap:8px;border:1px solid #4a3526;background:rgba(27,19,14,.88);border-radius:999px;padding:8px 14px;font-weight:600;white-space:nowrap}
  .chip i{width:8px;height:8px;border-radius:50%;background:#eba300;display:inline-block}
  .phone{border-radius:30px;border:6px solid #2a1c13;background:#000;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.8),0 0 0 1px #4a3526}
  .phone img,.screen img{display:block;width:100%}
  .screen{border-radius:14px;border:1px solid #4a3526;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.9)}
  .label{font-size:13px;color:#c9b8a6;text-align:center;margin-top:10px;font-weight:600}
`;
