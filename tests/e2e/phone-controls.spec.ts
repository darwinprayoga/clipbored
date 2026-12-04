import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { ADMIN_EMAIL, installMockSupabase, makeUser, MockDb } from "./mock-supabase";
import { appReady, clipboardTab, isSplitView, readKey, showTodo } from "./helpers";

/*
 * Phone sizes (the owner's mobile standard). A unit suite cannot see layout, so
 * these read real boxes and fire real touch taps. They fail when a phone class
 * is removed: that is their job.
 */

const item = (id: string, text: string, extra: object = {}) => ({
  id,
  text,
  description: "",
  completed: false,
  archived: false,
  priority: "-",
  createdAt: Date.now(),
  deadline: Date.now() + 30 * 3_600_000,
  ...extra,
});
const todos = [
  item("a", "Call the bank", { description: "Ask for the PIN letter", priority: "1", createdAt: Date.now() - 3000 }),
  item("b", "Buy milk", { priority: "2", createdAt: Date.now() - 2000 }),
  item("c", "Book the dentist", { createdAt: Date.now() - 1000 }),
];

async function openTodos(page: Page, tab: "active" | "archived" = "active") {
  await page.addInitScript(
    ({ list, tab }) => {
      if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.setItem("todos", JSON.stringify(list.map((x) => ({ ...x, archived: tab === "archived" }))));
        localStorage.setItem("todoActiveTab", JSON.stringify(tab));
      }
    },
    { list: todos, tab },
  );
  await page.goto("/");
  await expect(appReady(page)).toBeVisible();
  test.skip(await isSplitView(page), "phone layout only");
  await showTodo(page);
  await expect(page.getByText("Buy milk", { exact: true })).toBeVisible();
}

const row = (page: Page, i: number) => page.locator(".todo-container tbody tr").nth(i);
const description = (page: Page, i: number) => row(page, i).locator("[data-desc], textarea").last();

/** Name every tap area of one row so a click can be traced back to it. */
async function tagAreas(page: Page, i: number) {
  await page.evaluate((index) => {
    const tr = document.querySelectorAll(".todo-container tbody tr")[index];
    const tag = (el: Element | null | undefined, name: string) => el?.setAttribute("data-probe", name);
    const pad = (title: string) => tr.querySelector(`button[title="${title}"]`)?.parentElement;
    const cells = tr.querySelectorAll("td");
    const selecting = cells.length === 4;
    const priorityCell = cells[selecting ? 1 : 0];
    const titleCell = cells[selecting ? 2 : 1];
    const actionCell = cells[selecting ? 3 : 2];
    if (selecting) tag(cells[0].querySelector("span"), "checkbox");
    tag(priorityCell.querySelector("div"), "priority");
    tag(titleCell.querySelector(".cursor-pointer"), "title");
    tag(titleCell.querySelector("[data-desc]"), "description");
    tag(pad("Archived"), "archive");
    tag(pad("Mark as complete"), "complete");
    tag(pad("Restore"), "restore");
    tag(pad("Delete"), "delete");
    tag(actionCell.querySelector(":scope > div > div:last-child"), "eta");
  }, i);
}

const SIZES: Record<string, { w: number; h: number }> = {
  archive: { w: 32, h: 32 },
  complete: { w: 32, h: 32 },
  restore: { w: 32, h: 32 },
  delete: { w: 32, h: 32 },
  checkbox: { w: 32, h: 32 },
  priority: { w: 32, h: 32 },
  // Three stacked text targets cannot each be 32 inside a 57px row: the name
  // takes the 32, the description and the deadline share what is left (24).
  title: { w: 32, h: 32 },
  description: { w: 32, h: 24 },
  eta: { w: 32, h: 24 },
};

async function areaRects(page: Page, names: string[]) {
  const rects: Record<string, { x: number; y: number; width: number; height: number }> = {};
  for (const name of names) {
    const box = await page.locator(`[data-probe="${name}"]`).boundingBox();
    expect(box, `${name} area`).not.toBeNull();
    rects[name] = box!;
  }
  return rects;
}

async function checkRow(page: Page, names: string[]) {
  await tagAreas(page, 1);
  const rects = await areaRects(page, names);
  const rowBox = (await row(page, 1).boundingBox())!;
  expect(rowBox.height, "the row keeps its 57px").toBeLessThan(58.5);
  for (const name of names) {
    const r = rects[name];
    expect(r.width, `${name} width`).toBeGreaterThanOrEqual(SIZES[name].w - 0.5);
    expect(r.height, `${name} height`).toBeGreaterThanOrEqual(SIZES[name].h - 0.5);
    // never into the neighbouring row
    expect(r.y, `${name} top`).toBeGreaterThanOrEqual(rowBox.y - 0.5);
    expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(rowBox.y + rowBox.height + 0.5);
  }
  // no two areas overlap
  for (let a = 0; a < names.length; a++) {
    for (let b = a + 1; b < names.length; b++) {
      const p = rects[names[a]];
      const q = rects[names[b]];
      const ix = Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x);
      const iy = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y);
      expect(ix > 0.5 && iy > 0.5, `${names[a]} overlaps ${names[b]}`).toBe(false);
    }
  }
}

/**
 * Real touch taps inside each area. Chromium's touch adjustment hands a tap to
 * the nearest real box, and the outer 2-3px of an area that borders another
 * tappable box are the platform's own tolerance, so the points sit 5px inside
 * a top or bottom edge and 9px inside a side edge.
 */
async function tapEveryArea(page: Page, names: string[]) {
  const rects = await areaRects(page, names);
  await page.evaluate(() => {
    const w = window as unknown as { __hits: string[] };
    w.__hits = [];
    document.addEventListener(
      "click",
      (e) => {
        w.__hits.push((e.target as HTMLElement).closest("[data-probe]")?.getAttribute("data-probe") ?? "none");
        e.stopPropagation(); // the tap is recorded, not performed
      },
      true,
    );
  });
  const bad: string[] = [];
  for (const name of names) {
    const { x, y, width, height } = rects[name];
    const ey = 5; // from a top or bottom edge
    const ex = 9; // from a left or right edge: boxes side by side are the touchiest
    const cy = Math.min(8, height / 3);
    const points: [number, number][] = [
      [x + width / 2, y + height / 2],
      [x + width / 2, y + ey],
      [x + width / 2, y + height - ey],
      [x + ex, y + height / 2],
      [x + width - ex, y + height / 2],
      [x + ex, y + cy],
      [x + width - ex, y + cy],
      [x + ex, y + height - cy],
      [x + width - ex, y + height - cy],
    ];
    for (const [px, py] of points) {
      await page.evaluate(() => ((window as unknown as { __hits: string[] }).__hits.length = 0));
      await page.touchscreen.tap(px, py);
      const hits = await page.evaluate(() => (window as unknown as { __hits: string[] }).__hits.slice());
      if (hits.length !== 1 || hits[0] !== name) {
        bad.push(`${name} @ ${Math.round(px - x)},${Math.round(py - y)} -> ${hits.join("/") || "nothing"}`);
      }
    }
  }
  expect(bad, "a tap inside an area must reach that control").toEqual([]);
}

/** Walk out from the centre for as long as the point still reaches this control. */
async function expectReach(locator: Locator, min = 32) {
  await expect(locator).toBeVisible();
  const reach = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2);
    const cy = Math.round(r.top + r.height / 2);
    const owns = (x: number, y: number) => el.contains(document.elementFromPoint(x, y));
    const walk = (dx: number, dy: number) => {
      let n = 0;
      while (n < 40 && owns(cx + dx * (n + 1), cy + dy * (n + 1))) n++;
      return n;
    };
    return { w: walk(-1, 0) + walk(1, 0) + 1, h: walk(0, -1) + walk(0, 1) + 1 };
  });
  expect(reach.w, "tap width").toBeGreaterThanOrEqual(min);
  expect(reach.h, "tap height").toBeGreaterThanOrEqual(min);
}

test.describe("phone to-do controls", () => {
  test("the description rests as 12px text and is a 16px editor the moment it takes focus", async ({ page }) => {
    await openTodos(page);
    const rest = description(page, 1);
    expect(await rest.evaluate((el) => getComputedStyle(el).fontSize)).toBe("12px");
    const heightBefore = (await row(page, 1).boundingBox())!.height;

    // record the size of whatever takes focus, at the instant it takes it
    await page.evaluate(() => {
      (window as unknown as { __focus: string[] }).__focus = [];
      document.addEventListener("focusin", (e) => {
        const el = e.target as HTMLElement;
        if (el.matches("textarea, input")) (window as unknown as { __focus: string[] }).__focus.push(getComputedStyle(el).fontSize);
      });
    });
    await rest.click();
    const editor = row(page, 1).locator("textarea");
    await expect(editor).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { __focus: string[] }).__focus)).toEqual(["16px"]);

    await editor.fill("Semi-skimmed");
    await page.locator("body").click({ position: { x: 4, y: 300 } });
    await expect.poll(async () => (await readKey(page, "todos")).find((t: { id: string }) => t.id === "b").description).toBe("Semi-skimmed");
    // back to a 12px line once the editor closes, and the row is no taller than a line more
    await expect(row(page, 1).locator("textarea")).toHaveCount(0);
    expect(await description(page, 1).evaluate((el) => getComputedStyle(el).fontSize)).toBe("12px");
    expect((await row(page, 1).boundingBox())!.height).toBeLessThanOrEqual(heightBefore + 1);
  });

  test("the description button says what it is and what it does", async ({ page }) => {
    await openTodos(page);
    const filled = description(page, 0);
    await expect(filled).toHaveAttribute("role", "button");
    await expect(filled).toHaveAttribute("aria-label", "Ask for the PIN letter");
    const hint = await filled.getAttribute("aria-describedby");
    await expect(page.locator(`[id="${hint}"]`)).toHaveText(/edit description/i);
    // an empty one is named by its prompt
    await expect(description(page, 1)).toHaveAttribute("aria-label", /add a description/i);
  });

  test("an empty description prompt reads as a prompt, not as a note, and keeps the editor's font in the retro theme", async ({ page }) => {
    await openTodos(page);
    const style = (loc: Locator) => loc.evaluate((el) => ({ fontStyle: getComputedStyle(el).fontStyle, family: getComputedStyle(el).fontFamily }));
    const filled = await style(description(page, 0));
    const empty = await style(description(page, 1));
    expect(filled.fontStyle).toBe("normal");
    expect(empty.fontStyle).toBe("italic");

    await description(page, 1).click();
    const editor = await style(row(page, 1).locator("textarea"));
    expect(editor.fontStyle).toBe("normal");
    for (const look of ["retro", "blueprint"]) {
      await page.evaluate((l) => {
        document.documentElement.dataset.themeStyle = l;
      }, look);
      // a pixel / brand font on the body must not reach the resting text
      expect((await style(description(page, 2))).family, look).toBe(editor.family);
    }
  });

  test("opening a description closes the other editor in the same render, so no row slides under the finger", async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem("todos")) return;
      const long = "A long note that wraps over several lines on a phone, so the editor of this row is a good deal taller than its resting text.";
      const mk = (id: string, text: string, description: string, priority: string) => ({ id, text, description, completed: false, archived: false, priority, createdAt: 1, deadline: 0 });
      localStorage.setItem("todos", JSON.stringify([mk("a", "Row A", long, "1"), mk("b", "Row B", "", "2"), mk("c", "Row C", "short", "3")]));
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    });
    await page.goto("/");
    await expect(appReady(page)).toBeVisible();
    test.skip(await isSplitView(page), "phone layout only");
    await showTodo(page);
    await description(page, 0).click();
    await expect(row(page, 0).locator("textarea")).toBeFocused();
    const tall = (await row(page, 0).boundingBox())!.height;

    const next = (await description(page, 2).boundingBox())!;
    await page.touchscreen.tap(next.x + next.width / 2, next.y + next.height / 2);
    await expect(row(page, 2).locator("textarea")).toBeFocused();
    await expect(row(page, 0).locator("textarea")).toHaveCount(0);
    expect((await row(page, 0).boundingBox())!.height).toBeLessThan(tall);
    const settled = (await row(page, 2).locator("textarea").boundingBox())!.y;
    // the old 200ms collapse after blur must not move the new editor afterwards
    await page.waitForTimeout(450);
    expect((await row(page, 2).locator("textarea").boundingBox())!.y).toBe(settled);
  });

  test("every control in an active row has its own area, as tall as the row allows, inside the row", async ({ page }) => {
    await openTodos(page);
    await checkRow(page, ["priority", "title", "description", "archive", "complete", "eta"]);
  });

  test("every control in an archived row has its own area, as tall as the row allows, inside the row", async ({ page }) => {
    await openTodos(page, "archived");
    await checkRow(page, ["checkbox", "priority", "title", "description", "restore", "delete", "eta"]);
  });

  test("real touch taps inside every active-row area reach that control, archive and complete included", async ({ page }) => {
    await openTodos(page);
    await tagAreas(page, 1);
    await tapEveryArea(page, ["priority", "title", "description", "archive", "complete", "eta"]);
  });

  test("real touch taps inside every archived-row area reach that control, restore, delete and the checkbox included", async ({ page }) => {
    await openTodos(page, "archived");
    await tagAreas(page, 1);
    await tapEveryArea(page, ["checkbox", "priority", "title", "description", "restore", "delete", "eta"]);
  });

  test("a tap on the margin of a button does what the button does", async ({ page }) => {
    await openTodos(page);
    await tagAreas(page, 1);
    const box = (await page.locator('[data-probe="archive"]').boundingBox())!;
    // the left strip of the area lies outside the 24px button
    await page.touchscreen.tap(box.x + 5, box.y + box.height / 2);
    await expect.poll(async () => (await readKey(page, "todos")).find((t: { id: string }) => t.id === "b").archived).toBe(true);
  });

  test("delete and its confirmation work from the edge of their areas", async ({ page }) => {
    await openTodos(page, "archived");
    await tagAreas(page, 1);
    const del = (await page.locator('[data-probe="delete"]').boundingBox())!;
    await page.touchscreen.tap(del.x + del.width - 5, del.y + del.height - 8);
    const confirm = row(page, 1).getByTitle("Confirm Delete");
    await expect(confirm).toBeVisible();
    const pad = (await confirm.locator("..").boundingBox())!;
    expect(pad.height).toBeGreaterThanOrEqual(31.5);
    await page.touchscreen.tap(pad.x + 5, pad.y + pad.height - 8);
    await expect.poll(async () => (await readKey(page, "todos")).some((t: { id: string }) => t.id === "b")).toBe(false);
  });

  test("the dialog close and the calendar arrows have at least 32px to tap", async ({ page }) => {
    await openTodos(page);
    await row(page, 1).locator("td").last().locator("div").last().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expectReach(dialog.getByRole("button", { name: /close/i }));
    await expectReach(dialog.getByRole("button", { name: /previous month/i }));
    await expectReach(dialog.getByRole("button", { name: /next month/i }));
  });

  test("the history chips are 32px tall", async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem("clipboardHistory")) return;
      const now = Date.now();
      localStorage.setItem(
        "clipboardHistory",
        JSON.stringify([
          { id: "h1", content: "https://example.com/a", timestamp: now, type: "text", tags: ["work"] },
          { id: "h2", content: "plain words", timestamp: now - 1000, type: "text" },
        ]),
      );
      localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    });
    await page.goto("/");
    await expect(appReady(page)).toBeVisible();
    test.skip(await isSplitView(page), "phone layout only");
    await clipboardTab(page).click();
    await page.getByRole("button", { name: /history/i }).first().click();
    const chips = page.getByRole("group", { name: /filter/i }).getByRole("button");
    await expect(chips.first()).toBeVisible();
    expect(await chips.count()).toBeGreaterThanOrEqual(2);
    for (const chip of await chips.all()) expect((await chip.boundingBox())!.height).toBeGreaterThanOrEqual(31.5);
  });
});

async function phoneContext(browser: Browser, db: MockDb, user: ReturnType<typeof makeUser>) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "en-US",
    serviceWorkers: "block",
  });
  await installMockSupabase(context, db, user);
  return { context, page: await context.newPage() };
}

test.describe("phone drawers and admin", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === "desktop-chromium", "the desktop project has its own layout");
  });

  test("the cloud switch and the storage radios have 32px to tap", async ({ browser }) => {
    const zed = makeUser("zed@example.com", "Zed Zimmer");
    const db = new MockDb().addUser(zed, { has_premium: true, storage_type: "cloud" });
    const { context, page } = await phoneContext(browser, db, zed);
    await page.goto("/");
    await expect(async () => {
      if ((await page.getByRole("tab", { name: /data storage/i }).count()) === 0) await page.getByTestId("profile-trigger").click();
      await expect(page.getByRole("tab", { name: /data storage/i })).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
    await page.getByRole("tab", { name: /data storage/i }).click();
    await expectReach(page.getByTestId("cloud-sync-toggle"));
    for (const radio of await page.getByRole("radio").all()) await expectReach(radio);
    await context.close();
  });

  test("a long email wraps in the phone user list, so the whole address and the storage type are readable", async ({ browser }) => {
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const email = "someone.with.a.really.long.name@a-rather-long-company-domain.example.com";
    const db = new MockDb().addUser(admin).addUser(makeUser(email, "Long Mail"), { storage_type: "local" });
    const { context, page } = await phoneContext(browser, db, admin);
    await page.goto("/admin");
    await expect(page.getByTestId("admin-dashboard")).toBeVisible();
    await page.getByRole("tab", { name: /users/i }).click();
    const detail = page.getByTestId("user-row").filter({ hasText: "longmail" }).locator("div.text-muted-foreground");
    await expect(detail).toContainText(`${email} · local`);
    const fit = await detail.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = el.getBoundingClientRect();
      const rects = [...range.getClientRects()];
      return {
        ellipsis: getComputedStyle(el).textOverflow,
        clipped: el.scrollWidth > el.clientWidth,
        lines: new Set(rects.map((r) => Math.round(r.top))).size,
        right: Math.max(...rects.map((r) => r.right)) - box.right,
      };
    });
    expect(fit.ellipsis).toBe("clip");
    expect(fit.clipped).toBe(false);
    expect(fit.lines).toBeGreaterThan(1); // it wrapped
    expect(fit.right).toBeLessThanOrEqual(0.5);
    expect((await page.getByTestId("toggle-premium").last().boundingBox())!.height).toBeGreaterThanOrEqual(31.5);
    await context.close();
  });

  test("the user list is rows on a phone and a table from sm up, with a 32px button either way", async ({ browser }) => {
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const dan = makeUser("dan@example.com", "Dan Doe");
    const db = new MockDb().addUser(admin).addUser(dan);
    const { context, page } = await phoneContext(browser, db, admin);
    await page.goto("/admin");
    await expect(page.getByTestId("admin-dashboard")).toBeVisible();
    await page.getByRole("tab", { name: /users/i }).click();
    const rows = page.getByTestId("user-row");
    await expect(rows).toHaveCount(2);
    expect(await rows.first().evaluate((el) => el.tagName)).toBe("LI");
    await expect(page.locator("table")).toHaveCount(0);
    for (const button of await page.getByTestId("toggle-premium").all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(31.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    // from sm up the table is back
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.locator("table")).toBeVisible();
    expect(await rows.first().evaluate((el) => el.tagName)).toBe("TR");
    await context.close();
  });
});

test.describe("landing switch", () => {
  for (const width of [360, 430]) {
    test(`EN / ID is two 32px targets and the nav stays on one line at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/about");
      const links = page.locator(".ld-nav .ld-lang a");
      await expect(links).toHaveCount(2);
      const boxes = await Promise.all((await links.all()).map((l) => l.boundingBox()));
      for (const b of boxes) {
        expect(b!.width).toBeGreaterThanOrEqual(31.5);
        expect(b!.height).toBeGreaterThanOrEqual(31.5);
      }
      expect(boxes[0]!.x + boxes[0]!.width).toBeLessThanOrEqual(boxes[1]!.x + 0.5);
      expect((await page.locator(".ld-nav").first().boundingBox())!.height).toBeLessThan(60);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
});
