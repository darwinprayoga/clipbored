import { expect, test, type Locator, type Page } from "@playwright/test";
import { appReady, isSplitView, readKey, showTodo } from "./helpers";

const todos = [
  { id: "a", text: "Call the bank", description: "Ask for the PIN letter", completed: false, archived: false, priority: "1", createdAt: Date.now() - 3000, deadline: 0 },
  { id: "b", text: "Buy milk", description: "", completed: false, archived: false, priority: "2", createdAt: Date.now() - 2000, deadline: 0 },
  { id: "c", text: "Book the dentist", description: "", completed: false, archived: false, priority: "-", createdAt: Date.now() - 1000, deadline: 0 },
];

async function openTodos(page: Page) {
  await page.addInitScript((t) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("todos", JSON.stringify(t));
    }
  }, todos);
  await page.goto("/");
  await expect(appReady(page)).toBeVisible();
  test.skip(await isSplitView(page), "phone layout only");
  await showTodo(page);
  await expect(page.getByText("Buy milk", { exact: true })).toBeVisible();
}

const row = (page: Page, i: number) => page.locator(".todo-container tbody tr").nth(i);
const description = (page: Page, i: number) => row(page, i).locator("[data-desc], textarea").last();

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

  test("each row button has a hit area of at least 32px that no neighbour steals", async ({ page }) => {
    await openTodos(page);
    const buttons: Locator[] = [row(page, 1).getByTitle("Archived"), row(page, 1).getByTitle("Mark as complete")];
    const rowHeight = (await row(page, 1).boundingBox())!.height;
    expect(rowHeight).toBeLessThan(70);
    for (const button of buttons) {
      // walk out from the centre in each direction for as long as the point still reaches this button
      const reach = await button.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cx = Math.round(r.left + r.width / 2);
        const cy = Math.round(r.top + r.height / 2);
        const owns = (x: number, y: number) => el.contains(document.elementFromPoint(x, y));
        const walk = (dx: number, dy: number) => {
          let n = 0;
          while (n < 40 && owns(cx + dx * (n + 1), cy + dy * (n + 1))) n++;
          return n;
        };
        const left = walk(-1, 0), right = walk(1, 0), up = walk(0, -1), down = walk(0, 1);
        // the corners of that box belong to the button too (a plain rectangle, no notch)
        const corners = [[-left, -up], [right, -up], [-left, down], [right, down]].every(([dx, dy]) => owns(cx + dx, cy + dy));
        return { w: left + right + 1, h: up + down + 1, corners };
      });
      expect(reach.w).toBeGreaterThanOrEqual(32);
      expect(reach.h).toBeGreaterThanOrEqual(32);
      expect(reach.corners).toBe(true);
    }
    // the row did not grow to make room
    expect((await row(page, 1).boundingBox())!.height).toBe(rowHeight);
  });
});
