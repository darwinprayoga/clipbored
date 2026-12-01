import { expect, test, type Page } from "@playwright/test";
import { isSplitView, openApp, readKey, showClipboard, showTodo } from "./helpers";

const seedHistory = (items: object[]) => (page: Page) =>
  page.addInitScript((list) => {
    if (localStorage.getItem("clipboardHistory")) return;
    localStorage.setItem("clipboardHistory", JSON.stringify(list));
    localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    localStorage.setItem("todos", JSON.stringify([]));
  }, items);

const clip = (id: string, content: string, ageMs = 0, extra: object = {}) => ({
  id,
  content,
  timestamp: Date.now() - ageMs,
  type: "text",
  ...extra,
});

test.describe("command palette and shortcuts", () => {
  test("Ctrl+K opens the palette; typed text can become a task with a date", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    await page.keyboard.press("Control+k");
    const palette = page.getByTestId("command-palette");
    await expect(palette).toBeVisible();
    await page.keyboard.type("Call Evan tomorrow 4pm p1");
    // wait until the whole query was parsed (the option shows the priority)
    await palette.getByRole("option", { name: /add task: call evan.*p1/i }).click();
    await expect(palette).toHaveCount(0);

    await expect.poll(async () => (await readKey(page, "todos"))?.length).toBe(1);
    const [todo] = await readKey(page, "todos");
    expect(todo.text).toBe("Call Evan");
    expect(todo.priority).toBe("1");
    const due = new Date(todo.deadline);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(due.getDate()).toBe(tomorrow.getDate());
    expect(due.getHours()).toBe(16);
    await expect(page.getByRole("row", { name: /call evan/i })).toBeVisible();
  });

  test("the palette runs commands with the keyboard and saves text as a clip", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    await page.getByTestId("palette-trigger").click();
    await page.keyboard.type("settings");
    await expect(page.getByRole("option")).toHaveCount(3); // the command plus the two capture options
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog").getByRole("tab", { name: /themes/i }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByTestId("palette-trigger").click();
    await page.keyboard.type("remember the milk");
    await page.getByRole("option", { name: /save to clipboard: remember the milk/i }).click();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("remember the milk");
  });

  test("single keys work outside text fields and never while typing", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("");
    await page.keyboard.type("n/2?");
    await expect(box).toHaveValue("n/2?");
    await expect(page.getByTestId("command-palette")).toHaveCount(0);

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("n");
    await expect(page.getByPlaceholder(/enter task name/i)).toBeFocused();
  });
});

test.describe("quick add", () => {
  test("shows what it understood and saves the deadline and priority", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    await showTodo(page);
    await page.getByRole("button", { name: /^add task$/i }).click();
    const input = page.getByPlaceholder(/enter task name/i);
    await input.fill("Send invoice in 2 hours p2");
    await expect(page.getByTestId("quick-add-preview")).toContainText("Send invoice");
    await expect(page.getByTestId("quick-add-preview")).toContainText("P2");
    await input.press("Enter");

    const [todo] = await readKey(page, "todos");
    expect(todo.text).toBe("Send invoice");
    expect(todo.priority).toBe("2");
    expect(Math.abs(todo.deadline - (Date.now() + 2 * 3_600_000))).toBeLessThan(60_000);
  });

  test("a due task shows a count on the to-do tab", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
      localStorage.setItem(
        "todos",
        JSON.stringify([
          { id: "a", text: "Overdue thing", description: "", completed: false, archived: false, priority: "-", createdAt: 1, deadline: Date.now() - 3_600_000 },
          { id: "b", text: "Done thing", description: "", completed: true, archived: false, priority: "-", createdAt: 2, deadline: Date.now() - 3_600_000 },
          { id: "c", text: "Next week", description: "", completed: false, archived: false, priority: "-", createdAt: 3, deadline: Date.now() + 7 * 86_400_000 },
        ]),
      );
    });
    await openApp(page);
    await expect(page.getByTestId("due-badge")).toContainText("1");
  });
});

test.describe("launch URLs", () => {
  test("text shared into the app lands on the clipboard and the URL is cleaned", async ({ page }) => {
    await seedHistory([])(page);
    await page.goto("/?title=Prionation&text=Operations%20systems&url=https%3A%2F%2Fwww.prionation.io");
    const box = page.getByRole("textbox", { name: /clipboard/i });
    await expect(box).toHaveValue("Prionation\nOperations systems\nhttps://www.prionation.io");
    expect(new URL(page.url()).search).toBe("");
    await page.reload();
    await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue(/Operations systems/);
  });

  test("the new-task app shortcut opens the task field", async ({ page }) => {
    await seedHistory([])(page);
    await page.goto("/?action=new-task");
    await expect(page.getByPlaceholder(/enter task name/i)).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
  });

  test("the manifest declares the share target and shortcuts", async ({ request }) => {
    const manifest = await (await request.get("/manifest.json")).json();
    expect(manifest.share_target).toMatchObject({ action: "/", method: "GET" });
    expect(manifest.shortcuts.map((s: { url: string }) => s.url)).toEqual([
      "/?action=new-task",
      "/?action=paste",
      "/?action=history",
    ]);
    for (const shot of manifest.screenshots) {
      expect((await request.get(shot.src)).status()).toBe(200);
    }
  });
});

test.describe("clip types, tags and retention", () => {
  const items = [
    clip("l1", "https://www.prionation.io/en"),
    clip("c1", "#5865F2", 1000),
    clip("t1", "Ship v2 on Friday", 2000),
    clip("t2", "Old note from last month", 40 * 86_400_000),
    clip("t3", "Old but pinned", 41 * 86_400_000, { pinned: true }),
    clip("t4", "plain six", 3000),
  ];

  test("links and colours are recognised and can be filtered", async ({ page }) => {
    await seedHistory(items)(page);
    await openApp(page);
    await showClipboard(page);
    await page.getByRole("button", { name: /history/i }).click();
    const filters = page.getByRole("group", { name: /filter history/i });
    await filters.getByRole("button", { name: /^links$/i }).click();
    await expect(page.locator('[data-kind="link"]')).toHaveCount(1);
    await expect(page.locator('[data-kind="text"]')).toHaveCount(0);
    await expect(page.locator('[data-kind="link"] a')).toHaveAttribute("href", "https://www.prionation.io/en");

    await filters.getByRole("button", { name: /^colours$/i }).click();
    await page.locator('[data-kind="color"]').click();
    await expect(page.getByTestId("clip-swatch")).toBeVisible();
  });

  test("a clip can be tagged, found by its tag, and tags survive reload", async ({ page }) => {
    await seedHistory(items)(page);
    await openApp(page);
    await showClipboard(page);
    await page.getByRole("button", { name: /history/i }).click();
    await page.getByRole("textbox", { name: /search history/i }).fill("Ship v2");
    await expect(page.locator("[data-kind]")).toHaveCount(1); // wait for the list to filter
    await page.getByTestId("tag-history-item").first().click();
    await page.locator("#clip-tags").fill("Work, launch");
    await page.getByRole("button", { name: /^save$/i }).click();
    await page.getByRole("textbox", { name: /search history/i }).fill("");

    await page.getByRole("group", { name: /filter history/i }).getByRole("button", { name: "#work" }).click();
    await expect(page.locator("[data-kind]")).toHaveCount(1);
    await expect(page.locator("[data-kind]")).toContainText("Ship v2 on Friday");

    await page.reload();
    const saved = await readKey(page, "clipboardHistory");
    expect(saved.find((i: { id: string }) => i.id === "t1").tags).toEqual(["work", "launch"]);
  });

  test("retention removes old clips but keeps pinned ones", async ({ page }) => {
    await seedHistory(items)(page);
    await openApp(page);
    await showClipboard(page);
    await page.getByRole("button", { name: /history/i }).click();
    await page.getByTestId("history-settings").click();
    await page.locator("#history-retention").selectOption("week");
    await page.keyboard.press("Escape");

    await expect.poll(async () => (await readKey(page, "clipboardHistory")).map((i: { id: string }) => i.id).sort()).toEqual(
      ["c1", "l1", "t1", "t3", "t4"],
    );
    await page.reload();
    expect(await readKey(page, "historyRetention")).toBe("week");
  });

  test("with the privacy rule on, a password-like clip is not kept in history", async ({ page }) => {
    await seedHistory(items)(page);
    await openApp(page);
    await showClipboard(page);
    await page.getByRole("button", { name: /history/i }).click();
    await page.getByTestId("history-settings").click();
    await page.getByTestId("skip-secrets").check();
    await page.keyboard.press("Escape");

    const box = page.getByRole("textbox", { name: /clipboard/i });
    await box.click();
    await box.fill("Tr0ub4dor&3xyz");
    await page.getByRole("button", { name: /^clear$/i }).click();
    await expect(page.getByText(/not saved to history/i).first()).toBeVisible();
    const saved = await readKey(page, "clipboardHistory");
    expect(saved.some((i: { content: string }) => i.content.includes("Tr0ub4dor"))).toBe(false);
  });
});

test.describe("mascot and brand theme", () => {
  test("a character theme shows a mascot that hops to a click and can be hidden", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    await page.getByRole("button", { name: /^snow palace/i }).first().click();
    await page.keyboard.press("Escape");
    const mascot = page.getByTestId("theme-mascot");
    await expect(mascot).toBeVisible();

    const wide = await isSplitView(page);
    const target = wide ? { x: 640, y: 400 } : { x: 200, y: 420 };
    await page.mouse.click(target.x, target.y);
    await expect
      .poll(async () => {
        const box = await mascot.boundingBox();
        return box ? Math.hypot(box.x + box.width / 2 - target.x, box.y + box.height - target.y) : 999;
      })
      .toBeLessThan(60);

    // it must never swallow clicks
    expect(await mascot.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    await page.getByTestId("palette-trigger").click();
    await page.keyboard.type("mascot");
    await expect(page.getByRole("option").first()).toContainText(/mascot/i);
    await page.keyboard.press("Enter");
    await expect(mascot).toHaveCount(0);
  });

  test("the prionation.io theme uses the blueprint look", async ({ page }) => {
    await seedHistory([])(page);
    await openApp(page);
    await page.getByRole("button", { name: /^settings$/i }).click();
    await page.getByRole("button", { name: /^prionation\.io/i }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme-style", "blueprint");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--main-color").trim())).toBe("#5865f2");
  });
});
