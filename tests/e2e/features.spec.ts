import { expect, test } from "@playwright/test";
import { openApp, readKey, todoTab } from "./helpers";

test.describe("history pinning", () => {
  test("pinned items stay on top and survive trimming and reload", async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem("clipboardHistory")) return;
      const now = Date.now();
      const items = Array.from({ length: 60 }, (_, i) => ({
        id: `h${i}`,
        content: `entry ${i}`,
        timestamp: now - i * 1000,
        type: "text",
      }));
      localStorage.setItem("clipboardHistory", JSON.stringify(items));
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    });
    await openApp(page);
    // the oldest of 60 entries gets pinned, then new content pushes the history over the cap
    await page.getByRole("button", { name: /history/i }).click();
    await page.getByRole("textbox", { name: /search history/i }).fill("entry 59");
    await page.getByTestId("pin-history-item").first().click();
    await page.getByRole("textbox", { name: /search history/i }).fill("");

    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("fresh note");
    await page.getByRole("button", { name: /^clear$/i }).click();

    const history = await readKey(page, "clipboardHistory");
    expect(history[0].id).toBe("h59"); // pinned first
    expect(history[0].pinned).toBe(true);
    expect(history.filter((h: any) => !h.pinned).length).toBeLessThanOrEqual(50);

    await page.reload();
    const after = await readKey(page, "clipboardHistory");
    expect(after[0].pinned).toBe(true);
  });
});

test.describe("deadline reminders", () => {
  test("a task due within 15 minutes is announced once", async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem("todos")) return;
      localStorage.setItem(
        "todos",
        JSON.stringify([
          { id: "due-soon", text: "call the bank", description: "", completed: false, archived: false, priority: "-", createdAt: Date.now() - 1000, deadline: Date.now() + 5 * 60 * 1000 },
          { id: "far", text: "later task", description: "", completed: false, archived: false, priority: "-", createdAt: Date.now() - 500, deadline: Date.now() + 5 * 3600 * 1000 },
        ]),
      );
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    });
    await openApp(page);
    await todoTab(page).click();
    await page.getByTestId("reminders-toggle").click();
    await expect(page.getByText("Due soon").first()).toBeVisible();
    await expect(page.getByText("call the bank").first()).toBeVisible();
    expect(Object.keys((await readKey(page, "remindedIds")) ?? {})).toHaveLength(1);

    // not announced again after a reload
    await page.reload();
    await todoTab(page).click();
    await page.waitForTimeout(1500);
    await expect(page.getByText("Due soon")).toHaveCount(0);
  });
});

test.describe("robustness", () => {
  test("corrupt saved data does not crash the app", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("todos", JSON.stringify([null, 5, { id: "ok", text: "survivor" }]));
      localStorage.setItem("clipboardHistory", JSON.stringify([null, "x", { id: "c1", content: "kept", timestamp: 1, type: "text" }]));
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    });
    await openApp(page);
    await todoTab(page).click();
    await expect(page.getByText("survivor")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: /problem/i })).toHaveCount(0);
  });

  test("the saved theme is applied before the app hydrates", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("themeVars", JSON.stringify({ "--main-color": "#123456", "--app-background": "#fafafa" }));
    });
    await page.goto("/", { waitUntil: "commit" });
    await page.waitForFunction(() => document.documentElement.style.getPropertyValue("--main-color") === "#123456");
  });
});
