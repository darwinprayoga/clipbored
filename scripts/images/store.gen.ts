import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { prionationLogoSvg } from "../../data/prionation-logo";
import { BASE_CSS, OUT, PUBLIC, ROOT, SHOTS, capture, compose, dataUri } from "./helpers";

// Store listing images (Chrome/Edge/Firefox, Google Play, Product Hunt, Microsoft Store):
//   node extension/build.mjs && npx playwright test -c playwright.extension.config.ts   (popup shots)
//   npx playwright test -c playwright.images.config.ts store
const STORE = path.join(OUT, "store");
const POPUP = path.join(ROOT, "test-results/extension/shots");

test("generate store listing images", async ({ browser, page }) => {
  for (const f of ["popup-clips-dark.png", "popup-tasks-dark.png"]) {
    if (!fs.existsSync(path.join(POPUP, f))) throw new Error(`Missing ${f}: run the extension tests first (see the comment at the top).`);
  }
  fs.mkdirSync(STORE, { recursive: true });
  const logo = dataUri(path.join(PUBLIC, "logo.svg"));
  const icon = dataUri(path.join(PUBLIC, "icon-512x512.png"));
  const capsule = (h: number) => prionationLogoSvg("#ffffff", "#120c09", h);
  const popupClips = dataUri(path.join(POPUP, "popup-clips-dark.png"));
  const popupTasks = dataUri(path.join(POPUP, "popup-tasks-dark.png"));

  // ---- raw app captures -------------------------------------------------------
  const desktopFile = path.join(SHOTS, "store-desktop.png");
  await capture(browser, desktopFile, { theme: "paper cards", scheme: "light", width: 1280, height: 800, scale: 2, history: true });
  const desktop = dataUri(desktopFile);

  // Google Play phone screenshots: the real app at 1080x1920 (9:16)
  const phones: [string, Parameters<typeof capture>[2]][] = [
    ["play-phone-1-clipboard-history.png", { theme: "paper cards", scheme: "light", width: 360, height: 640, scale: 3, history: true }],
    ["play-phone-2-quick-add.png", { theme: "paper cards", scheme: "light", width: 360, height: 640, scale: 3, tab: "todo", quickAdd: "Call Evan tomorrow 4pm p1", fewTodos: true }],
    ["play-phone-3-todo.png", { theme: "paper", width: 360, height: 640, scale: 3, tab: "todo" }],
    ["play-phone-4-theme-retro.png", { theme: "pocket color", width: 360, height: 640, scale: 3, history: true }],
    ["play-phone-5-theme-cards.png", { theme: "holo cards", width: 360, height: 640, scale: 3, tab: "todo" }],
  ];
  for (const [name, opts] of phones) await capture(browser, path.join(STORE, name), opts);
  const phone = (i: number) => dataUri(path.join(STORE, phones[i][0]));

  // Microsoft Store / general desktop screenshot (1920x1080)
  await capture(browser, path.join(STORE, "desktop-1920x1080.png"), { theme: "paper cards", scheme: "light", width: 1280, height: 720, scale: 1.5, history: true });

  // ---- building blocks ----------------------------------------------------------
  const css = `<style>${BASE_CSS}
    h1{font-weight:800;letter-spacing:-.02em;line-height:1.05}
    .sub{color:#d5c8ba;line-height:1.4}
    .popup{border-radius:14px;border:1px solid #4a3526;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.9),0 0 0 6px rgba(240,58,23,.12)}
    .popup img{display:block;width:100%}
    .menu{background:#241811;border:1px solid #4a3526;border-radius:10px;padding:6px;font-size:15px;box-shadow:0 30px 60px -20px rgba(0,0,0,.9);width:330px}
    .menu div{padding:8px 12px;border-radius:6px;color:#d5c8ba;display:flex;gap:10px;align-items:center}
    .menu .on{background:#dd3311;color:#fff;font-weight:600}
    .menu hr{border:0;border-top:1px solid #4a3526;margin:6px 0}
    .doc{background:#1b130e;border:1px solid #3a2a1e;border-radius:14px;padding:28px 30px;font-size:18px;line-height:1.6;color:#d5c8ba}
    mark{background:#b3260a;color:#fff;border-radius:3px;padding:1px 2px}
  </style>`;
  const hero = (w: number, h: number, eyebrow: string, title: string, sub: string, right: string, opts: { titleSize?: number; textWidth?: number } = {}) => `${css}
  <div class="stage" style="width:${w}px;height:${h}px">
    <div style="position:absolute;left:${Math.round(w * 0.055)}px;top:${Math.round(h * 0.11)}px;width:${opts.textWidth ?? Math.round(w * 0.43)}px">
      <img src="${logo}" style="width:${Math.round(w * 0.17)}px;display:block">
      <div class="pixel" style="font-size:${Math.max(9, Math.round(w / 116))}px;color:#eba300;margin-top:${Math.round(h * 0.07)}px">[ ${eyebrow} ]</div>
      <h1 style="font-size:${opts.titleSize ?? Math.round(w / 22)}px;margin-top:14px">${title}</h1>
      <p class="sub" style="font-size:${Math.round(w / 58)}px;margin-top:18px">${sub}</p>
    </div>
    <div style="position:absolute;left:${Math.round(w * 0.055)}px;bottom:${Math.round(h * 0.07)}px;display:flex;align-items:center;gap:10px;color:#c9b8a6;font-size:${Math.round(w / 85)}px;font-weight:500">
      <span>clip.prionation.io</span><span style="opacity:.4">·</span><span>by</span>${capsule(Math.round(w / 50))}
    </div>
    ${right}
  </div>`;

  // ---- Chrome Web Store / Edge / Firefox screenshots: 1280x800 ----------------
  const W = 1280, H = 800;
  await compose(page, path.join(STORE, "extension-1-clips-1280x800.png"), W, H, 1, hero(W, H, "browser extension",
    "Clipboard history in your toolbar",
    "Open the window and what you just copied is saved. Search it, pin it, click to copy it back.",
    `<div class="popup" style="position:absolute;width:440px;left:760px;top:76px"><img src="${popupClips}"></div>`));

  await compose(page, path.join(STORE, "extension-2-tasks-1280x800.png"), W, H, 1, hero(W, H, "quick tasks",
    "Jot a task without leaving the page",
    "A small to-do list sits next to your clips. Turn any clip into a task with one click.",
    `<div class="popup" style="position:absolute;width:440px;left:760px;top:76px"><img src="${popupTasks}"></div>`));

  await compose(page, path.join(STORE, "extension-3-right-click-1280x800.png"), W, H, 1, hero(W, H, "right-click",
    "Select, right-click, saved",
    "Save a selection, a link or the page address from the right-click menu. Or add the selection as a task.",
    `<div class="doc" style="position:absolute;left:700px;top:120px;width:500px">
       <div style="font-weight:800;color:#fff;font-size:22px;margin-bottom:10px">Launch notes</div>
       The release moves to Thursday. <mark>Send the invoice after the demo and share the staging link with the team.</mark> The changelog goes out the same day.
     </div>
     <div class="menu" style="position:absolute;left:820px;top:330px">
       <div>Copy</div><div>Search the web for “Send the invoice…”</div><div>Print…</div><hr>
       <div class="on"><img src="${icon}" style="width:18px;height:18px">Save selection to Clipbored</div>
       <div><img src="${icon}" style="width:18px;height:18px">Add selection as a task</div><hr>
       <div>Inspect</div>
     </div>`));

  await compose(page, path.join(STORE, "extension-4-app-1280x800.png"), W, H, 1, hero(W, H, "works with the app",
    "Send a clip to the full app",
    "The free Clipbored web app adds deadlines, tags, themes and optional sync. The extension works fine without it.",
    `<div class="screen" style="position:absolute;left:640px;top:150px;width:900px"><img src="${desktop}"></div>`, { textWidth: 520 }));

  // ---- promo tiles ---------------------------------------------------------------
  await compose(page, path.join(STORE, "chrome-promo-small-440x280.png"), 440, 280, 1, `${css}
  <div class="stage" style="width:440px;height:280px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center">
    <img src="${icon}" style="width:84px;height:84px">
    <img src="${logo}" style="width:210px">
    <div style="font-size:17px;font-weight:600;color:#d5c8ba">Clipboard history &amp; to-do</div>
  </div>`);

  await compose(page, path.join(STORE, "chrome-marquee-1400x560.png"), 1400, 560, 1, hero(1400, 560, "browser extension",
    "Clipboard history and quick tasks",
    "Keep what you copy and what you need to do, one click away.",
    `<div class="popup" style="position:absolute;width:330px;left:900px;top:44px"><img src="${popupClips}"></div>
     <div class="popup" style="position:absolute;width:300px;left:1140px;top:120px;opacity:.96"><img src="${popupTasks}"></div>`,
    { titleSize: 54, textWidth: 720 }));

  // ---- Google Play feature graphic: 1024x500 (converted to JPEG afterwards: no alpha allowed)
  await compose(page, path.join(STORE, "play-feature-1024x500.png"), 1024, 500, 1, hero(1024, 500, "your daily hand",
    "Clipboard and to-do in one app",
    "History with pins and tags. Tasks you add by typing. Works offline.",
    `<div class="phone" style="position:absolute;width:190px;left:610px;top:90px;transform:rotate(-6deg)"><img src="${phone(3)}"></div>
     <div class="phone" style="position:absolute;width:190px;left:810px;top:90px;transform:rotate(6deg)"><img src="${phone(4)}"></div>
     <div class="phone" style="position:absolute;width:206px;left:702px;top:54px"><img src="${phone(0)}"></div>`,
    { titleSize: 42, textWidth: 500 }));

  // ---- Product Hunt gallery: 1270x760 ---------------------------------------------
  const PW = 1270, PH = 760;
  await compose(page, path.join(STORE, "producthunt-1-1270x760.png"), PW, PH, 1, hero(PW, PH, "your daily hand",
    "Clipboard history and a to-do list in one app",
    "Free, local-first and offline. No account needed.",
    `<div class="screen" style="position:absolute;left:640px;top:130px;width:860px"><img src="${desktop}"></div>
     <div class="phone" style="position:absolute;width:200px;left:1010px;top:300px"><img src="${phone(1)}"></div>`,
    { titleSize: 50, textWidth: 540 }));

  await compose(page, path.join(STORE, "producthunt-2-1270x760.png"), PW, PH, 1, hero(PW, PH, "plan by typing",
    "“Call Evan tomorrow 4pm p1”",
    "Type it and you get a task with a deadline and a priority. Ctrl/⌘ K captures from anywhere in the app.",
    `<div class="phone" style="position:absolute;width:250px;left:700px;top:100px"><img src="${phone(1)}"></div>
     <div class="phone" style="position:absolute;width:250px;left:970px;top:160px"><img src="${phone(2)}"></div>`,
    { titleSize: 50, textWidth: 560 }));

  await compose(page, path.join(STORE, "producthunt-3-1270x760.png"), PW, PH, 1, hero(PW, PH, "browser extension",
    "Save from any page with a right-click",
    "The Chrome, Edge and Firefox extension keeps clips and quick tasks in your toolbar.",
    `<div class="popup" style="position:absolute;width:330px;left:690px;top:90px"><img src="${popupClips}"></div>
     <div class="popup" style="position:absolute;width:300px;left:940px;top:190px"><img src="${popupTasks}"></div>`,
    { titleSize: 50, textWidth: 560 }));

  await compose(page, path.join(STORE, "producthunt-4-1270x760.png"), PW, PH, 1, hero(PW, PH, "themes",
    "Pick your mood",
    "Clean workspace, retro handheld, 3D cards, or a pixel mascot that follows your clicks.",
    `<div class="phone" style="position:absolute;width:220px;left:640px;top:130px;transform:rotate(-5deg)"><img src="${phone(3)}"></div>
     <div class="phone" style="position:absolute;width:220px;left:1010px;top:130px;transform:rotate(5deg)"><img src="${phone(4)}"></div>
     <div class="phone" style="position:absolute;width:236px;left:818px;top:90px"><img src="${phone(2)}"></div>`,
    { titleSize: 50, textWidth: 520 }));
});
