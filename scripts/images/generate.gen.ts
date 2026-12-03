import { test } from "@playwright/test";
import path from "node:path";
import { builtInThemes } from "../../data/themes";
import { prionationLogoSvg } from "../../data/prionation-logo";
import { BASE_CSS, OUT, PUBLIC, SHOTS, capture, compose, dataUri } from "./helpers";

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
  const capsule = (h: number) => prionationLogoSvg("#ffffff", "#120c09", h);

  // The main shots use the theme closest to the logo: cream paper and axe red
  const main = { theme: "paper cards", scheme: "light" as const };

  // ---- 1. store screenshots (manifest) --------------------------------------
  await capture(browser, path.join(PUBLIC, "ss1.png"), { ...main, width: 360, height: 640, scale: 3, history: true });
  await capture(browser, path.join(PUBLIC, "ss2.png"), { ...main, width: 360, height: 640, scale: 3, tab: "todo", quickAdd: "Call Evan tomorrow 4pm p1", fewTodos: true });
  await capture(browser, path.join(PUBLIC, "ss3.png"), { ...main, width: 1280, height: 800, scale: 1.5 });

  // ---- 2. raw material for the compositions ----------------------------------
  const phoneThemes = ["paper cards", "pocket color", "holo cards", "bubblegum pop", "pocket rpg", "snow palace", "city hero", "paper", "night arcade", "power up", "thunder bolt", "prionation.io"];
  const phone: Record<string, string> = {};
  for (const [i, theme] of phoneThemes.entries()) {
    const file = path.join(SHOTS, `phone-${theme.replace(/[ .]/g, "-")}.png`);
    await capture(browser, file, { theme, scheme: theme === main.theme ? main.scheme : undefined, width: 360, height: 640, scale: 2, tab: i % 2 ? "todo" : "clipboard", history: i % 4 === 0 });
    phone[theme] = dataUri(file);
  }
  const desktopFile = path.join(SHOTS, "desktop.png");
  await capture(browser, desktopFile, { ...main, width: 1280, height: 760, scale: 2, history: true });
  const paletteFile = path.join(SHOTS, "palette.png");
  await capture(browser, paletteFile, { ...main, width: 1280, height: 760, scale: 3, palette: "Call Evan tomorrow 4pm p1", paletteOnly: true });

  const chips = (size: number) =>
    POINTS.concat(`${themeCount} themes`).map((p) => `<span class="chip" style="font-size:${size}px"><i></i>${p}</span>`).join("");

  // ---- 3. share thumbnail (Open Graph, LinkedIn) -----------------------------
  const og = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1200px;height:630px">
    <div style="position:absolute;left:60px;top:54px;width:560px">
      <img src="${logo}" style="width:300px;display:block">
      <div class="pixel" style="font-size:11px;color:#eba300;margin-top:26px">[ your daily hand ]</div>
      <h1 style="font-size:54px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin-top:14px">Clipboard and to-do in one app</h1>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:26px">${chips(16)}</div>
    </div>
    <div style="position:absolute;left:60px;bottom:44px;display:flex;align-items:center;gap:12px;color:#c9b8a6;font-size:16px;font-weight:500">
      <span>clip.prionation.io</span><span style="opacity:.4">·</span><span>by</span>${capsule(30)}
    </div>
    <div class="phone" style="position:absolute;width:226px;left:672px;top:120px;transform:rotate(-7deg)"><img src="${phone["pocket color"]}"></div>
    <div class="phone" style="position:absolute;width:226px;left:948px;top:120px;transform:rotate(7deg)"><img src="${phone["holo cards"]}"></div>
    <div class="phone" style="position:absolute;width:248px;left:796px;top:70px"><img src="${phone[main.theme]}"></div>
  </div>`;
  const ogPng = path.join(OUT, "share-thumbnail@2x.png");
  await compose(page, ogPng, 1200, 630, 2, og);
  await compose(page, path.join(SHOTS, "og-1x.png"), 1200, 630, 1, og);
  // LinkedIn link preview: 1200x627 (1.91:1), the same picture three pixels shorter
  await compose(page, path.join(OUT, "linkedin-thumbnail-1200x627.png"), 1200, 627, 1, og.replace("height:630px", "height:627px"));

  // ---- 4. themes showcase -----------------------------------------------------
  const grid = phoneThemes
    .map((t) => `<div><div class="phone" style="border-radius:22px;border-width:4px"><img src="${phone[t]}"></div><div class="label">${t}</div></div>`)
    .join("");
  const themes = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1600px;height:1340px;padding:64px 72px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end">
      <div>
        <img src="${logo}" style="width:240px;display:block">
        <div class="pixel" style="font-size:11px;color:#eba300;margin-top:26px">[ themes ]</div>
        <h1 style="font-size:60px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin-top:12px">${themeCount} themes. Pick your mood.</h1>
        <p style="font-size:22px;color:#c9b8a6;margin-top:14px;max-width:900px">Retro handheld, 3D cards, clean workspace, or one with a pixel mascot that follows your clicks. Or build your own.</p>
      </div>
      <div style="display:flex;align-items:center;gap:12px;color:#c9b8a6;font-size:18px;font-weight:500;padding-bottom:6px"><span>by</span>${capsule(34)}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:26px 28px;margin-top:44px">${grid}</div>
  </div>`;
  await compose(page, path.join(OUT, "themes-showcase.png"), 1600, 1340, 1.5, themes);

  // ---- 5. features overview ----------------------------------------------------
  const feature = (title: string, body: string) =>
    `<div style="border:1px solid #3a2a1e;background:rgba(27,19,14,.9);border-radius:16px;padding:18px 20px"><div style="font-weight:800;font-size:20px">${title}</div><div style="color:#c9b8a6;font-size:16px;line-height:1.45;margin-top:6px">${body}</div></div>`;
  const features = `<style>${BASE_CSS}</style>
  <div class="stage" style="width:1600px;height:1000px;padding:60px 72px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <img src="${logo}" style="width:240px;display:block">
      <div style="display:flex;align-items:center;gap:12px;color:#c9b8a6;font-size:18px;font-weight:500"><span>by</span>${capsule(34)}</div>
    </div>
    <div style="display:grid;grid-template-columns:520px 1fr;gap:48px;margin-top:40px;align-items:start">
      <div>
        <div class="pixel" style="font-size:11px;color:#eba300">[ why clipbored ]</div>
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
        <div class="screen" style="position:absolute;left:-10px;top:470px;width:620px;border-color:#dd3311"><img src="${dataUri(paletteFile)}"></div>
        <div class="phone" style="position:absolute;right:30px;top:330px;width:230px"><img src="${phone["bubblegum pop"]}"></div>
      </div>
    </div>
  </div>`;
  await compose(page, path.join(OUT, "features-overview.png"), 1600, 1000, 1.5, features);
});
