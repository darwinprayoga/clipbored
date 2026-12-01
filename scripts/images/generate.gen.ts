import { test, type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { builtInThemes } from "../../data/themes";
import { prionationLogoSvg } from "../../data/prionation-logo";

const ROOT = path.resolve(__dirname, "../..");
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(ROOT, "marketing");
const SHOTS = path.join(ROOT, "test-results/images/shots");

const HOUR = 3_600_000;

/** Demo content: believable, and it exercises clip types, tags, pins and due dates. */
const seed = (theme: string, opts: { history?: boolean; tab?: "clipboard" | "todo"; fewTodos?: boolean } = {}) => {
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
    clipboardEditMode: false,
    clipboardShowHistory: !!opts.history,
    clipboardText: "Launch checklist\n\n- Send the invoice after the demo\n- Share the staging link with the team\n- Post the changelog\n\nBrand blue #5865F2",
    clipboardHistory: [
      { id: "h1", content: "https://www.prionation.io", timestamp: now - 0.2 * HOUR, type: "text", pinned: true, tags: ["links"] },
      { id: "h2", content: "#5865F2", timestamp: now - 0.6 * HOUR, type: "text", tags: ["brand"] },
      { id: "h3", content: "Ship v2 on Friday. Send the invoice after demo.", timestamp: now - 1.5 * HOUR, type: "text", tags: ["work"] },
      { id: "h4", content: "hello@prionation.io", timestamp: now - 3 * HOUR, type: "text" },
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

async function capture(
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
    /** screenshot only the open command palette */
    paletteOnly?: boolean;
  },
) {
  const context = await browser.newContext({
    viewport: { width: o.width, height: o.height },
    deviceScaleFactor: o.scale,
    isMobile: o.width < 700,
    hasTouch: o.width < 700,
    colorScheme: "dark",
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

const dataUri = (file: string) => {
  const ext = path.extname(file).slice(1);
  const mime = ext === "svg" ? "image/svg+xml" : `image/${ext}`;
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
};

/** Render an HTML composition on a page that already has the app's fonts. */
async function compose(page: Page, file: string, width: number, height: number, scale: number, html: string) {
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

const BASE_CSS = `
  *{box-sizing:border-box;margin:0;padding:0}
  .stage{position:relative;overflow:hidden;background:#08090d;color:#fff;font-family:var(--font-brand),system-ui,sans-serif;
    background-image:radial-gradient(60% 70% at 78% 40%,rgba(88,101,242,.28),transparent 70%),radial-gradient(40% 50% at 8% 100%,rgba(255,122,0,.14),transparent 70%),
      linear-gradient(rgba(88,101,242,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(88,101,242,.16) 1px,transparent 1px),
      linear-gradient(rgba(88,101,242,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(88,101,242,.06) 1px,transparent 1px);
    background-size:auto,auto,160px 160px,160px 160px,32px 32px,32px 32px}
  .pixel{font-family:var(--font-pixel-title),monospace;text-transform:uppercase;letter-spacing:.08em}
  .chip{display:inline-flex;align-items:center;gap:8px;border:1px solid #2a2f45;background:rgba(13,17,28,.85);border-radius:999px;padding:8px 14px;font-weight:600;white-space:nowrap}
  .chip i{width:8px;height:8px;border-radius:50%;background:#5865f2;display:inline-block}
  .phone{border-radius:30px;border:6px solid #1b1e2b;background:#000;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.8),0 0 0 1px #2e3350}
  .phone img,.screen img{display:block;width:100%}
  .screen{border-radius:14px;border:1px solid #2e3350;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.9)}
  .label{font-size:13px;color:#babbbe;text-align:center;margin-top:10px;font-weight:600}
`;

const POINTS = [
  "Clipboard + to-do in one",
  "History with pins and tags",
  "Type “tomorrow 4pm” to plan",
  "Ctrl/⌘ K for everything",
  "Works offline",
];

test("generate store screenshots and marketing images", async ({ browser, page }) => {
  const themeCount = builtInThemes.length;
  const logo = dataUri(path.join(PUBLIC, "logo.svg"));
  const capsule = (h: number) => prionationLogoSvg("#ffffff", "#08090d", h);

  // ---- 1. store screenshots (manifest) --------------------------------------
  await capture(browser, path.join(PUBLIC, "ss1.png"), { theme: "prionation.io", width: 360, height: 640, scale: 3, history: true });
  await capture(browser, path.join(PUBLIC, "ss2.png"), { theme: "prionation.io", width: 360, height: 640, scale: 3, tab: "todo", quickAdd: "Call Evan tomorrow 4pm p1", fewTodos: true });
  await capture(browser, path.join(PUBLIC, "ss3.png"), { theme: "prionation.io", width: 1280, height: 800, scale: 1.5 });

  // ---- 2. raw material for the compositions ----------------------------------
  const phoneThemes = ["prionation.io", "pocket color", "holo cards", "bubblegum pop", "pocket rpg", "snow palace", "city hero", "paper", "night arcade", "power up", "thunder bolt", "workspace"];
  const phone: Record<string, string> = {};
  for (const [i, theme] of phoneThemes.entries()) {
    const file = path.join(SHOTS, `phone-${theme.replace(/[ .]/g, "-")}.png`);
    await capture(browser, file, { theme, width: 360, height: 640, scale: 2, tab: i % 2 ? "todo" : "clipboard", history: i % 4 === 0 });
    phone[theme] = dataUri(file);
  }
  const desktopFile = path.join(SHOTS, "desktop.png");
  await capture(browser, desktopFile, { theme: "prionation.io", width: 1280, height: 760, scale: 2, history: true });
  const paletteFile = path.join(SHOTS, "palette.png");
  await capture(browser, paletteFile, { theme: "prionation.io", width: 1280, height: 760, scale: 3, palette: "Call Evan tomorrow 4pm p1", paletteOnly: true });

  const chips = (size: number) =>
    POINTS.concat(`${themeCount} themes`).map((p) => `<span class="chip" style="font-size:${size}px"><i></i>${p}</span>`).join("");

  // ---- 3. share thumbnail (Open Graph, LinkedIn) -----------------------------
  const og = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1200px;height:630px">
    <div style="position:absolute;left:60px;top:54px;width:560px">
      <img src="${logo}" style="width:300px;display:block">
      <div class="pixel" style="font-size:11px;color:#8f98ff;margin-top:26px">[ your daily hand ]</div>
      <h1 style="font-size:54px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin-top:14px">Clipboard and to-do in one app</h1>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:26px">${chips(16)}</div>
    </div>
    <div style="position:absolute;left:60px;bottom:44px;display:flex;align-items:center;gap:12px;color:#babbbe;font-size:16px;font-weight:500">
      <span>clip.prionation.io</span><span style="opacity:.4">·</span><span>by</span>${capsule(30)}
    </div>
    <div class="phone" style="position:absolute;width:226px;left:672px;top:120px;transform:rotate(-7deg)"><img src="${phone["pocket color"]}"></div>
    <div class="phone" style="position:absolute;width:226px;left:948px;top:120px;transform:rotate(7deg)"><img src="${phone["holo cards"]}"></div>
    <div class="phone" style="position:absolute;width:248px;left:796px;top:70px"><img src="${phone["prionation.io"]}"></div>
  </div>`;
  const ogPng = path.join(OUT, "share-thumbnail@2x.png");
  await compose(page, ogPng, 1200, 630, 2, og);
  await compose(page, path.join(SHOTS, "og-1x.png"), 1200, 630, 1, og);

  // ---- 4. themes showcase -----------------------------------------------------
  const grid = phoneThemes
    .map((t) => `<div><div class="phone" style="border-radius:22px;border-width:4px"><img src="${phone[t]}"></div><div class="label">${t}</div></div>`)
    .join("");
  const themes = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1600px;height:1340px;padding:64px 72px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end">
      <div>
        <img src="${logo}" style="width:240px;display:block">
        <div class="pixel" style="font-size:11px;color:#8f98ff;margin-top:26px">[ themes ]</div>
        <h1 style="font-size:60px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin-top:12px">${themeCount} themes. Pick your mood.</h1>
        <p style="font-size:22px;color:#babbbe;margin-top:14px;max-width:900px">Retro handheld, 3D cards, clean workspace, or one with a pixel mascot that follows your clicks. Or build your own.</p>
      </div>
      <div style="display:flex;align-items:center;gap:12px;color:#babbbe;font-size:18px;font-weight:500;padding-bottom:6px"><span>by</span>${capsule(34)}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:26px 28px;margin-top:44px">${grid}</div>
  </div>`;
  await compose(page, path.join(OUT, "themes-showcase.png"), 1600, 1340, 1.5, themes);

  // ---- 5. features overview ----------------------------------------------------
  const feature = (title: string, body: string) =>
    `<div style="border:1px solid #1f2230;background:rgba(13,17,28,.9);border-radius:16px;padding:18px 20px"><div style="font-weight:800;font-size:20px">${title}</div><div style="color:#babbbe;font-size:16px;line-height:1.45;margin-top:6px">${body}</div></div>`;
  const features = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1600px;height:1000px;padding:60px 72px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <img src="${logo}" style="width:240px;display:block">
      <div style="display:flex;align-items:center;gap:12px;color:#babbbe;font-size:18px;font-weight:500"><span>by</span>${capsule(34)}</div>
    </div>
    <div style="display:grid;grid-template-columns:520px 1fr;gap:48px;margin-top:40px;align-items:start">
      <div>
        <div class="pixel" style="font-size:11px;color:#8f98ff">[ why clipbored ]</div>
        <h1 style="font-size:52px;line-height:1.06;font-weight:800;letter-spacing:-.02em;margin-top:12px">Everything you copy and everything you owe, in one place.</h1>
        <div style="display:grid;gap:12px;margin-top:28px">
          ${feature("Clipboard that remembers", "History with search, pins, tags, and smart types for links, colours and images.")}
          ${feature("Plan by typing", "“Call Evan tomorrow 4pm p1” becomes a task with a deadline and a priority.")}
          ${feature("Keyboard first", "Ctrl/⌘ K runs any command, finds a clip, or captures a new task.")}
          ${feature("Yours, offline", "Works without an account or a connection. Optional cloud sync between devices.")}
        </div>
      </div>
      <div style="position:relative;height:800px">
        <div class="screen" style="position:absolute;right:-140px;top:10px;width:1060px"><img src="${dataUri(desktopFile)}"></div>
        <div class="screen" style="position:absolute;left:-10px;top:470px;width:620px;border-color:#5865f2"><img src="${dataUri(paletteFile)}"></div>
        <div class="phone" style="position:absolute;right:30px;top:330px;width:230px"><img src="${phone["bubblegum pop"]}"></div>
      </div>
    </div>
  </div>`;
  await compose(page, path.join(OUT, "features-overview.png"), 1600, 1000, 1.5, features);
});
