import { expect, test } from "@playwright/test";
import { isSplitView, openApp } from "./helpers";

test.describe("layout", () => {
  test("wide screens show clipboard and to-do side by side; phones use bottom tabs", async ({ page }) => {
    await openApp(page);
    const viewport = page.viewportSize()!;
    if (await isSplitView(page)) {
      await expect(page.getByRole("textbox", { name: /clipboard/i })).toBeVisible();
      await expect(page.getByRole("button", { name: /^add task$/i })).toBeVisible();
      await expect(page.getByRole("tab", { name: /to-do/i })).toHaveCount(0);
      const clip = (await page.getByRole("region", { name: /clipboard/i }).boundingBox())!;
      const todo = (await page.getByRole("region", { name: /to-do/i }).boundingBox())!;
      expect(todo.x).toBeGreaterThan(clip.x + clip.width - 1);
    } else {
      const tab = page.getByRole("tab", { name: /to-do/i });
      const box = (await tab.boundingBox())!;
      // in thumb reach: bottom fifth of the screen, and a comfortable target
      expect(box.y).toBeGreaterThan(viewport.height * 0.8);
      expect(box.height).toBeGreaterThanOrEqual(44);
      await tab.click();
      await expect(page.getByRole("button", { name: /^add task$/i })).toBeVisible();
    }
    // header actions never push the page sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("theme styles", () => {
  for (const [name, style] of [["pocket rpg", "retro"], ["holo cards", "cards"]] as const) {
    test(`"${name}" applies the ${style} look and keeps it after reload`, async ({ page }) => {
      await openApp(page);
      await page.getByRole("button", { name: /^settings$/i }).click();
      await page.getByRole("button", { name: new RegExp(`^${name}`, "i") }).first().click();
      await expect(page.locator("html")).toHaveAttribute("data-theme-style", style);
      await page.keyboard.press("Escape");

      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme-style", style);
      await expect(page.getByRole("button", { name: /about clipbored/i })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      // a plain theme removes the look again
      await page.getByRole("button", { name: /^settings$/i }).click();
      await page.getByRole("button", { name: /^paper$/i }).first().click();
      await expect(page.locator("html")).not.toHaveAttribute("data-theme-style", /.+/);
    });
  }
});
