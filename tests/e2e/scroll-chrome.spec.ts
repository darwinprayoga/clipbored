import { expect, test, type Page } from "@playwright/test";
import { appReady, isSplitView } from "./helpers";

// Enough tasks that the page scrolls well past the 200px the bars need
const todos = Array.from({ length: 40 }, (_, i) => ({
  id: `t${i}`,
  text: `Task number ${i}`,
  description: "",
  completed: false,
  archived: false,
  priority: String((i % 4) + 1),
  createdAt: Date.now() - i * 1000,
  deadline: 0,
}));

// mouse.wheel does not exist in mobile WebKit, so scroll the page itself
const scrollBy = (page: Page, y: number) => page.evaluate((dy) => window.scrollBy(0, dy), y);

const chrome = (page: Page) => page.locator("main[data-chrome]").getAttribute("data-chrome");

test.describe("phone bars give way to the page", () => {
  test("scrolling down hides the top bar and the tab bar, a small scroll up brings them back", async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("todos", JSON.stringify(t)), todos);
    await page.goto("/");
    await expect(appReady(page)).toBeVisible();
    test.skip(await isSplitView(page), "wide screens keep their bars");

    await page.getByRole("tab", { name: /to-do/i }).click();
    await expect(page.getByText("Task number 0", { exact: true })).toBeVisible();
    const nav = page.getByRole("navigation", { name: /main/i });
    const topBar = page.locator(".top-bar");
    await expect(nav).toBeInViewport();
    expect(await chrome(page)).toBe("shown");

    await scrollBy(page, 600);
    await expect.poll(() => chrome(page)).toBe("hidden");
    await expect(nav).not.toBeInViewport();
    await expect(topBar).not.toBeInViewport();
    await expect(nav).toHaveAttribute("inert", "");

    await scrollBy(page, -40);
    await expect.poll(() => chrome(page)).toBe("shown");
    await expect(nav).toBeInViewport();
    await expect(topBar).toBeInViewport();

    // the top of the page always shows them (wait out the transition: scrolls inside it are ignored)
    await page.waitForTimeout(500);
    await scrollBy(page, 900);
    await expect.poll(() => chrome(page)).toBe("hidden");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => chrome(page)).toBe("shown");
  });

  test("a dialog keeps the bars where they are", async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("todos", JSON.stringify(t)), todos);
    await page.goto("/");
    await expect(appReady(page)).toBeVisible();
    test.skip(await isSplitView(page), "wide screens keep their bars");
    await page.getByRole("tab", { name: /to-do/i }).click();
    await expect(page.getByText("Task number 0", { exact: true })).toBeVisible();
    await scrollBy(page, 600);
    await expect.poll(() => chrome(page)).toBe("hidden");
    await page.waitForTimeout(300);
    await scrollBy(page, -40);
    await expect.poll(() => chrome(page)).toBe("shown");
    await page.waitForTimeout(500);
    // the logo opens the landing page now, so the profile drawer is the dialog here
    await page.getByTestId("profile-trigger").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await scrollBy(page, 300);
    await page.waitForTimeout(400);
    expect(await chrome(page)).toBe("shown");
  });

  test("the landing page's floating nav and base give way the same way", async ({ page }) => {
    await page.goto("/about");
    const root = page.locator(".ld");
    await expect(root).toBeVisible();
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, "wide screens keep their nav");
    const nav = page.locator(".ld-nav");
    await expect(nav).toBeInViewport();
    await scrollBy(page, 1500);
    await expect.poll(() => root.getAttribute("data-chrome")).toBe("hidden");
    await expect(nav).not.toBeInViewport();
    await expect(nav).toHaveAttribute("inert", "");
    await page.waitForTimeout(300);
    await scrollBy(page, -40);
    await expect.poll(() => root.getAttribute("data-chrome")).toBe("shown");
    await expect(nav).toBeInViewport();
  });
});
