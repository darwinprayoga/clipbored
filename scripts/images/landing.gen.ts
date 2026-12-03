import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { PUBLIC, ROOT, capture } from "./helpers";

// Screenshots used by the landing pages (public/landing):
//   npx playwright test -c playwright.images.config.ts landing
const OUT = path.join(PUBLIC, "landing");
const POPUP = path.join(ROOT, "test-results/extension/shots/popup-clips-light.png");

test("generate landing page screenshots", async ({ browser }) => {
  fs.mkdirSync(OUT, { recursive: true });
  const light = { theme: "paper", scheme: "light" as const };
  // The big product shots use the theme closest to the logo: cream paper and axe red
  const brand = { theme: "paper cards", scheme: "light" as const };
  await capture(browser, path.join(OUT, "desktop.jpg"), { ...brand, width: 1280, height: 760, scale: 1.5, history: true });
  await capture(browser, path.join(OUT, "step-history.jpg"), { ...brand, width: 1100, height: 720, scale: 1.5, history: true, view: "clipboard" });
  await capture(browser, path.join(OUT, "step-quick-add.jpg"), { ...brand, width: 1100, height: 720, scale: 1.5, view: "todo", tab: "todo", quickAdd: "Call Evan tomorrow 4pm p1", fewTodos: true });
  await capture(browser, path.join(OUT, "step-palette.jpg"), { ...brand, width: 1100, height: 720, scale: 1.5, palette: "Call Evan tomorrow 4pm p1" });
  await capture(browser, path.join(OUT, "phone-paper.jpg"), { ...light, width: 360, height: 640, scale: 2, history: true });
  await capture(browser, path.join(OUT, "phone-todo.jpg"), { ...light, width: 360, height: 640, scale: 2, tab: "todo" });
  for (const [file, theme] of [["phone-retro.jpg", "pocket color"], ["phone-cards.jpg", "holo cards"], ["phone-pop.jpg", "bubblegum pop"]] as const) {
    await capture(browser, path.join(OUT, file), { theme, width: 360, height: 640, scale: 2, tab: file === "phone-cards.jpg" ? "todo" : "clipboard", history: file === "phone-retro.jpg" });
  }
  if (fs.existsSync(POPUP)) fs.copyFileSync(POPUP, path.join(OUT, "extension.png"));
});
