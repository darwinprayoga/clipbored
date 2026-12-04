import { expect, test, type Page } from "@playwright/test";
import { appReady, openApp, readKey, showClipboard } from "./helpers";

// A brand-new visitor: nothing stored yet
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("first visit", () => {
  test("a new visitor sets the text size and a theme, once", async ({ page }) => {
    await page.goto("/");
    const dialog = page.getByTestId("onboarding");
    await expect(dialog).toBeVisible();
    const size = dialog.getByTestId("onboarding-size-value");
    await expect(size).toHaveText("16px");

    // + and - step through the sizes
    await dialog.getByRole("button", { name: /larger text/i }).click();
    await expect(size).toHaveText("18px");
    await dialog.getByRole("button", { name: /smaller text/i }).click();
    await dialog.getByRole("button", { name: /smaller text/i }).click();
    await expect(size).toHaveText("14px");

    // the slider can be dragged (and moved with the keyboard)
    const thumb = dialog.getByRole("slider");
    const box = (await thumb.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 600, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(size).toHaveText("24px");
    await expect(dialog.getByRole("button", { name: /larger text/i })).toBeDisabled();
    await thumb.press("ArrowLeft");
    await expect(size).toHaveText("20px");
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--font-size-base"),
      ),
    ).toBe("20px");

    // exactly the three starter themes, applied as soon as one is picked
    const themes = dialog.getByRole("button", { pressed: false }).filter({ hasText: /city hero|bubblegum pop|pocket color/i });
    await expect(themes).toHaveCount(3);
    await dialog.getByRole("button", { name: /bubblegum pop/i }).click();
    await expect(dialog.getByRole("button", { name: /bubblegum pop/i })).toHaveAttribute("aria-pressed", "true");
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--app-background"),
      ),
    ).toBe("#fff0f7");

    await dialog.getByRole("button", { name: /^start$/i }).click();
    await expect(dialog).toBeHidden();
    expect((await readKey(page, "currentTheme")).name).toBe("bubblegum pop");
    expect((await readKey(page, "appFontSize")).size).toBe(20);

    // not shown again
    await page.reload();
    await expect(appReady(page)).toBeVisible();
    await expect(page.getByRole("textbox", { name: /clipboard/i }).or(page.getByRole("tab", { name: /clipboard/i })).first()).toBeVisible();
    await expect(page.getByTestId("onboarding")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--font-size-base"),
      ),
    ).toBe("20px");
  });

  test("people who already used the app are not asked to set it up", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true })));
    await openApp(page);
    await showClipboard(page);
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toBeVisible();
    await expect(page.getByTestId("onboarding")).toHaveCount(0);
  });
});

/** The clipboard is read-only until it is clicked. */
async function typeInClipboard(page: Page, text: string) {
  const box = page.getByRole("textbox", { name: /clipboard/i });
  await box.click();
  await box.pressSequentially(text);
}

test.describe("sign-in banner", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("onboardingDone", "true"));
  });

  test("appears at the top centre once a signed-out visitor types", async ({ page }) => {
    await openApp(page);
    await showClipboard(page);
    const nudge = page.getByTestId("login-nudge");
    await expect(nudge).toHaveCount(0);

    await typeInClipboard(page, "hello");
    await expect(nudge).toBeVisible();
    await expect(nudge).toContainText(/sign in so your message doesn.t disappear in 3 days/i);
    const box = (await nudge.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
    expect(box.y).toBeLessThan(80);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);

    // closing it keeps it away, also after a reload
    await nudge.getByRole("button", { name: /close/i }).click();
    await expect(nudge).toHaveCount(0);
    await page.reload();
    await showClipboard(page);
    await typeInClipboard(page, " again");
    await page.waitForTimeout(300);
    await expect(nudge).toHaveCount(0);
  });

  for (const width of [360, 390, 430]) {
    test(`its Sign in link and its close button are 32px tall on a ${width}px phone`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp(page);
      await showClipboard(page);
      await typeInClipboard(page, "hello");
      const nudge = page.getByTestId("login-nudge");
      await expect(nudge).toBeVisible();
      const box = await nudge.boundingBox();
      for (const button of await nudge.getByRole("button").all()) {
        const b = (await button.boundingBox())!;
        expect(b.height).toBeGreaterThanOrEqual(31.5);
        expect(b.width).toBeGreaterThanOrEqual(31.5);
      }
      // the 32px link did not make the banner taller than its 32px close button needs
      expect(box!.height).toBeLessThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }

  for (const width of [640, 820, 1280]) {
    test(`from sm up (${width}px) the sign-in line keeps its inline layout, so the pill is as before`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp(page);
      await showClipboard(page);
      await typeInClipboard(page, "hello");
      const nudge = page.getByTestId("login-nudge");
      await expect(nudge).toBeVisible();
      const style = await nudge.getByRole("button", { name: /sign in/i }).evaluate((el) => {
        const link = getComputedStyle(el);
        const line = getComputedStyle(el.parentElement!);
        return {
          line: line.display,
          link: link.display,
          marginLeft: link.marginLeft,
          paddingLeft: link.paddingLeft,
          minHeight: link.minHeight,
        };
      });
      expect(style).toEqual({ line: "block", link: "inline-block", marginLeft: "0px", paddingLeft: "0px", minHeight: "0px" });
    });
  }

  test("its link opens sign-in", async ({ page }) => {
    await openApp(page);
    await showClipboard(page);
    await typeInClipboard(page, "hi");
    await page.getByTestId("login-nudge").getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("button", { name: /google/i })).toBeVisible();
    await expect(page.getByTestId("login-nudge")).toHaveCount(0);
  });
});
