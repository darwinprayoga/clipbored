import { expect, test } from "@playwright/test";
import { appReady, isSplitView, openApp, readKey, showTodo, todoTab, trackConsoleErrors } from "./helpers";

test.describe("clipboard", () => {
  test("text survives reload and a cleared clipboard stays cleared", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openApp(page);

    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("remember the milk");
    await page.reload();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("remember the milk");

    await page.getByRole("button", { name: /^clear$/i }).click();
    await expect(page.getByText("Clipboard cleared").first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("");
    expect(errors).toEqual([]);
  });

  test("undo restores the cleared text", async ({ page }) => {
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("undo me");
    await page.getByRole("button", { name: /^clear$/i }).click();
    await page.getByRole("button", { name: /^undo$/i }).click();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("undo me");
  });

  test("clearing saves the text to history and history can be searched", async ({ page }) => {
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    for (const word of ["alpha note", "bravo note", "charlie note"]) {
      await box.click();
      await box.fill(word);
      await page.getByRole("button", { name: /^clear$/i }).click();
    }
    await page.getByRole("button", { name: /history/i }).click();
    await expect(page.getByText("charlie note").first()).toBeVisible();
    const search = page.getByRole("textbox", { name: /search history/i });
    await expect(search).toBeVisible();
    await search.fill("bravo");
    await expect(page.getByText("bravo note").first()).toBeVisible();
    await expect(page.getByText("alpha note")).toHaveCount(0);
  });

  test("picking a history item keeps the current content in history", async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("clipboardHistory")) {
        localStorage.setItem(
          "clipboardHistory",
          JSON.stringify([{ id: "h1", content: "history item", timestamp: Date.now() - 1000, type: "text" }]),
        );
      }
    });
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("first thing");
    await page.getByRole("button", { name: /history/i }).click();
    await page.getByText("history item").click();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("history item");
    const saved = await readKey(page, "clipboardHistory");
    expect(JSON.stringify(saved)).toContain("first thing");
  });
});

test.describe("todo", () => {
  test("Enter adds tasks, form stays open, and tasks persist", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openApp(page);
    await showTodo(page);

    await page.getByRole("button", { name: /add task/i }).click();
    const input = page.getByPlaceholder(/enter task name/i);
    await input.fill("write tests");
    await input.press("Enter");
    await expect(page.getByText("write tests")).toBeVisible();
    await expect(input).toBeVisible();
    await expect(input).toHaveValue("");
    await input.fill("   ");
    await input.press("Enter"); // blank is ignored
    await input.fill("ship it");
    await input.press("Enter");

    await page.reload();
    await showTodo(page);
    await expect(page.getByText("write tests")).toBeVisible();
    await expect(page.getByText("ship it")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("complete, archive completed, restore, delete with undo", async ({ page }) => {
    await openApp(page);
    await showTodo(page);
    await page.getByRole("button", { name: /add task/i }).click();
    const input = page.getByPlaceholder(/enter task name/i);
    await input.fill("temp task");
    await input.press("Enter");
    await input.press("Escape");

    const row = page.getByRole("row", { name: /temp task/i });
    await row.getByTitle(/mark as complete/i).click(); // complete toggle (the description is also a button on phones)
    await page.getByRole("button", { name: /archive completed/i }).click();
    await expect(page.getByText(/archived 2 task|archived \d+ task/i).first()).toBeVisible();

    await page.getByRole("tab", { name: /archived/i }).click();
    await expect(page.getByText("temp task")).toBeVisible();
    await page.getByRole("row", { name: /temp task/i }).getByRole("checkbox").click();
    await page.getByRole("button", { name: /delete selected/i }).click();
    await expect(page.getByText(/deleted 1 task/i).first()).toBeVisible();
    await page.getByRole("button", { name: /^undo$/i }).click();
    await expect(page.getByText("temp task")).toBeVisible();
  });

  test("deadline dialog starts at a sane date and the deadline can be removed", async ({ page }) => {
    await openApp(page);
    await showTodo(page);
    await page.getByRole("button", { name: /add task/i }).click();
    const input = page.getByPlaceholder(/enter task name/i);
    await input.fill("deadline task");
    await input.press("Enter");
    await input.press("Escape");

    await page.getByRole("row", { name: /deadline task/i }).getByText(/click to set the eta/i).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/1970/)).toHaveCount(0);
    // pick today's date cell (selected/today highlighted) then save
    await dialog.getByRole("gridcell").filter({ hasText: new RegExp(`^${new Date().getDate()}$`) }).first().click();
    await dialog.getByRole("button", { name: /^save$/i }).click();
    const rowAfter = page.getByRole("row", { name: /deadline task/i });
    await expect(rowAfter.getByText(/click to set the eta/i)).toHaveCount(0);

    await rowAfter.getByText(/today|overdue|due|tomorrow|left|now/i).first().click();
    await page.getByRole("button", { name: /remove deadline/i }).click();
    await expect(page.getByRole("row", { name: /deadline task/i }).getByText(/click to set the eta/i)).toBeVisible();
  });

  test("todos are not re-seeded after the user deletes everything", async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => localStorage.setItem("todos", "[]"));
    await page.reload();
    await showTodo(page);
    await expect(page.getByRole("row")).toHaveCount(1); // header only
  });
});

test.describe("storage", () => {
  test("legacy cookie data is migrated to localStorage once and cookies are removed", async ({ page, context }) => {
    await context.addCookies([
      {
        name: "clipboardText",
        value: encodeURIComponent(JSON.stringify("from the old cookie")),
        url: "http://localhost:3100",
      },
      {
        name: "dataStorageExpires",
        value: encodeURIComponent(JSON.stringify("Mon, 01 Jan 2035 00:00:00 GMT")),
        url: "http://localhost:3100",
      },
    ]);
    await openApp(page);
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("from the old cookie");
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "clipboardText")).toBeUndefined();
    expect(await readKey(page, "clipboardText")).toBe("from the old cookie");
  });

  test("a change in one tab shows up in another tab (storage event)", async ({ page, context }) => {
    await openApp(page);
    const second = await context.newPage();
    await openApp(second);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("synced across tabs");
    await expect(second.getByRole("textbox", { name: /clipboard/i })).toHaveValue("synced across tabs");
  });

  test("no cookies are written for app data", async ({ page, context }) => {
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("x".repeat(6000)); // would have exceeded the old 4 KB cookie limit
    await page.reload();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("x".repeat(6000));
    const cookies = await context.cookies();
    expect(cookies.filter((c) => /clipboard|todos|userActivities/.test(c.name))).toEqual([]);
  });

  test("a failing localStorage write shows a message instead of failing silently", async ({ page }) => {
    await openApp(page);
    // the pane saves once when it mounts: break storage only after that
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toBeVisible();
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (k === "clipboardText") throw new DOMException("quota", "QuotaExceededError");
        return orig.call(this, k, v);
      };
    });
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("too big");
    await expect(page.getByText(/could not save/i).first()).toBeVisible();
  });
});

test.describe("shell", () => {
  test("drawers do not reopen after a reload", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.reload();
    await expect(appReady(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("last tab is restored", async ({ page }) => {
    await openApp(page);
    test.skip(await isSplitView(page), "wide screens show both tools at once");
    await showTodo(page);
    await page.reload();
    await expect(page.getByRole("tab", { name: /to-do/i })).toHaveAttribute("data-state", "active");
  });

  test("no horizontal scroll on the main screen", async ({ page }) => {
    await openApp(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("security headers are present", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    // Only Clipbored itself and prionation.io (its Lab embed) may frame the app.
    expect(res.headers()["content-security-policy"]).toBe(
      "frame-ancestors 'self' https://www.prionation.io https://prionation.io",
    );
  });

  test("privacy and terms pages render", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/terms");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
