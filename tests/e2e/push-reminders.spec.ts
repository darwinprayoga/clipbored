import { expect, test, type Browser } from "@playwright/test";
import { MockDb, installMockSupabase, makeUser, type MockUser } from "./mock-supabase";
import { isSplitView, showTodo } from "./helpers";

const HOUR = 3_600_000;

/** The push service is external: stand in for the browser's push plumbing. */
const fakePush = () => {
  const state = { sub: null as null | { endpoint: string }, unsubscribed: 0 };
  const makeSub = () => ({
    endpoint: "https://push.example/device-1",
    toJSON: () => ({ endpoint: "https://push.example/device-1", keys: { p256dh: "p".repeat(87), auth: "a".repeat(22) } }),
    unsubscribe: async () => {
      state.sub = null;
      state.unsubscribed++;
      return true;
    },
  });
  const registration = {
    pushManager: {
      getSubscription: async () => state.sub,
      subscribe: async (options: { userVisibleOnly: boolean; applicationServerKey: Uint8Array }) => {
        (window as any).__subscribeOptions = {
          userVisibleOnly: options.userVisibleOnly,
          keyLength: options.applicationServerKey.byteLength,
        };
        state.sub = makeSub();
        return state.sub;
      },
    },
    showNotification: async () => {},
  };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistration: async () => registration, ready: Promise.resolve(registration), register: async () => registration, addEventListener() {} },
  });
  (window as any).PushManager = function PushManager() {};
  (window as any).Notification = { permission: "granted", requestPermission: async () => "granted" };
  (window as any).__pushState = state;
};

async function open(browser: Browser, db: MockDb, user: MockUser | null, todos: object[]) {
  const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block" });
  await installMockSupabase(context, db, user);
  await context.addInitScript(fakePush);
  await context.addInitScript((list) => {
    if (localStorage.getItem("todos")) return;
    localStorage.setItem("hasSeeded", JSON.stringify({ clipboard: true, todos: true }));
    localStorage.setItem("todos", JSON.stringify(list));
    localStorage.setItem("clipboardHistory", "[]");
  }, todos);
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: /about clipbored/i })).toBeVisible();
  if (!(await isSplitView(page))) await showTodo(page);
  return { context, page };
}

const task = (id: string, text: string, deadline: number) => ({
  id, text, description: "", completed: false, archived: false, priority: "-", createdAt: Date.now(), deadline,
});

test.describe("push reminders (app closed)", () => {
  test("a signed-in user registers the device and reminders follow the task list", async ({ browser }) => {
    const user = makeUser("pat@example.com", "Pat Push");
    const db = new MockDb().addUser(user);
    const deadline = Date.now() + 48 * HOUR;
    const { context, page } = await open(browser, db, user, [
      task("t1", "Send the invoice", deadline),
      task("t2", "No deadline here", 0),
    ]);

    await page.getByRole("button", { name: /remind me/i }).click();
    await expect(page.getByText(/even when the app is closed/i).first()).toBeVisible();

    // the device is subscribed with this app's key and saved for this user
    await expect.poll(() => db.tables.push_subscriptions.length).toBe(1);
    expect(db.tables.push_subscriptions[0]).toMatchObject({ endpoint: "https://push.example/device-1", uid: user.id });
    expect(await page.evaluate(() => (window as any).__subscribeOptions)).toEqual({ userVisibleOnly: true, keyLength: 65 });

    // only the task with a deadline is mirrored, 15 minutes ahead
    await expect.poll(() => db.reminders[user.id]?.length, { timeout: 10_000 }).toBe(1);
    expect(db.reminders[user.id][0]).toMatchObject({ todo_id: "t1", title: "Due soon", body: "Send the invoice" });
    expect(new Date(db.reminders[user.id][0].remind_at).getTime()).toBe(deadline - 15 * 60_000);

    // completing the task withdraws its reminder
    await page.getByRole("row", { name: /send the invoice/i }).getByTitle("Mark as complete").click();
    await expect.poll(() => db.reminders[user.id]?.length, { timeout: 10_000 }).toBe(0);

    // survives a reload without asking again
    db.tables.push_subscriptions.length = 0;
    await page.reload();
    await expect.poll(() => db.tables.push_subscriptions.length).toBe(1);

    // turning reminders off removes the device and the server-side list
    if (!(await isSplitView(page))) await showTodo(page);
    db.reminders[user.id] = [{ todo_id: "stale" }];
    await page.getByRole("button", { name: /deadline reminders on/i }).click();
    await expect.poll(() => db.tables.push_subscriptions.length).toBe(0);
    await expect.poll(() => db.reminders[user.id].length).toBe(0);
    expect(await page.evaluate(() => (window as any).__pushState.unsubscribed)).toBe(1);
    await context.close();
  });

  test("signed-out users keep in-app reminders and are told how to get push", async ({ browser }) => {
    const db = new MockDb();
    const { context, page } = await open(browser, db, null, [task("t1", "Send the invoice", Date.now() + 48 * HOUR)]);
    await page.getByRole("button", { name: /remind me/i }).click();
    await expect(page.getByText(/sign in to also get them/i).first()).toBeVisible();
    expect(db.tables.push_subscriptions).toHaveLength(0);
    expect(await page.evaluate(() => (window as any).__pushState.sub)).toBeNull();
    await context.close();
  });

  test("a backend that is not ready does not break reminders", async ({ browser }) => {
    const user = makeUser("quinn@example.com", "Quinn");
    const db = new MockDb().addUser(user);
    const { context, page } = await open(browser, db, user, [task("t1", "Send the invoice", Date.now() + 48 * HOUR)]);
    db.failNext = { match: /rpc\/save_push_subscription/, status: 404, body: { message: "function not found", code: "PGRST202" } };
    await page.getByRole("button", { name: /remind me/i }).click();
    await expect(page.getByText(/reminders work while the app is open/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /deadline reminders on/i })).toBeVisible();
    await context.close();
  });
});
