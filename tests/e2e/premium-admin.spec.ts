import { expect, test, type Browser, type Page } from "@playwright/test";
import { ADMIN_EMAIL, installMockSupabase, makeUser, MockDb, type MockUser } from "./mock-supabase";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

async function userPage(browser: Browser, db: MockDb, user: MockUser | null) {
  const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block" });
  await installMockSupabase(context, db, user);
  const page = await context.newPage();
  return { context, page };
}

async function openDataTab(page: Page) {
  await page.goto("/");
  // The drawer can close again if the session finishes loading right after
  // the click, so open it until the tab is really there.
  await expect(async () => {
    if ((await page.getByRole("tab", { name: /data storage/i }).count()) === 0) {
      await page.getByTestId("profile-trigger").click();
    }
    await expect(page.getByRole("tab", { name: /data storage/i })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("tab", { name: /data storage/i }).click();
}

const fillRequest = async (page: Page, v: { name?: string; email?: string; whatsapp?: string }) => {
  if (v.name !== undefined) await page.getByTestId("upgrade-name").fill(v.name);
  if (v.email !== undefined) await page.getByTestId("upgrade-email").fill(v.email);
  if (v.whatsapp !== undefined) await page.getByTestId("upgrade-whatsapp").fill(v.whatsapp);
};

test.describe("premium request (user side)", () => {
  test("validates the form, creates a request and shows its status", async ({ browser }) => {
    const alice = makeUser("alice@example.com", "Alice Anderson");
    const db = new MockDb().addUser(alice);
    const { context, page } = await userPage(browser, db, alice);

    await openDataTab(page);
    await page.getByTestId("upgrade-button").click();
    const modal = page.getByTestId("upgrade-modal");
    await expect(modal).toBeVisible();
    // prefilled from the account
    await expect(page.getByTestId("upgrade-name")).toHaveValue("Alice Anderson");
    await expect(page.getByTestId("upgrade-email")).toHaveValue("alice@example.com");

    // invalid input is blocked with inline errors and nothing is sent
    await fillRequest(page, { name: "A", email: "nope", whatsapp: "12" });
    await page.getByTestId("upgrade-submit").click();
    await expect(page.getByTestId("upgrade-error-name")).toBeVisible();
    await expect(page.getByTestId("upgrade-error-email")).toBeVisible();
    await expect(page.getByTestId("upgrade-error-whatsapp")).toBeVisible();
    expect(db.requests).toHaveLength(0);

    await fillRequest(page, { name: "Alice Anderson", email: "alice@example.com", whatsapp: "+62 812-3456-7890" });
    await page.getByTestId("upgrade-submit").click();
    await expect(page.getByTestId("upgrade-success")).toBeVisible();
    expect(db.requests).toHaveLength(1);
    expect(db.requests[0]).toMatchObject({ uid: alice.id, status: "pending_payment", whatsapp: "+6281234567890" });

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("request-status-card")).toBeVisible();
    await expect(page.getByTestId("request-status-badge")).toContainText(/payment/i);
    await context.close();
  });

  test("uploads a receipt, rejects bad files, and can cancel", async ({ browser }) => {
    const bob = makeUser("bob@example.com", "Bob Builder");
    const db = new MockDb().addUser(bob);
    const { context, page } = await userPage(browser, db, bob);
    await openDataTab(page);
    await page.getByTestId("upgrade-button").click();
    await fillRequest(page, { whatsapp: "081234567890" });
    await page.getByTestId("upgrade-submit").click();
    await expect(page.getByTestId("upgrade-success")).toBeVisible();
    await page.keyboard.press("Escape");

    // wrong type
    await page.getByTestId("receipt-input").setInputFiles({ name: "receipt.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
    await expect(page.getByText(/jpg|png|pdf|image/i).first()).toBeVisible();
    expect(db.objects.size).toBe(0);

    // valid image
    await page.getByTestId("receipt-input").setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByTestId("request-status-badge")).toContainText(/review|received|submitted/i);
    expect(db.requests[0].status).toBe("receipt_submitted");
    expect([...db.objects.keys()][0].startsWith(bob.id + "/")).toBe(true);

    await page.getByTestId("cancel-request-button").click();
    await page.getByRole("alertdialog").getByRole("button", { name: /cancel request|yes|confirm/i }).last().click();
    await expect.poll(() => db.requests[0].status).toBe("cancelled");
    await context.close();
  });

  test("a second open request is handled gracefully", async ({ browser }) => {
    const carol = makeUser("carol@example.com", "Carol");
    const db = new MockDb().addUser(carol);
    db.requests.push({ id: "r-existing", uid: carol.id, name: "Carol", email: "carol@example.com", whatsapp: "+6281234567890", status: "pending_payment", receipt_path: null, admin_note: null, created_at: new Date().toISOString() });
    const { context, page } = await userPage(browser, db, carol);
    await openDataTab(page);
    // the existing request is shown instead of offering a new one
    await expect(page.getByTestId("request-status-card")).toBeVisible();
    await context.close();
  });

  test("anonymous users are asked to sign in instead of seeing the form", async ({ browser }) => {
    const db = new MockDb();
    const { context, page } = await userPage(browser, db, null);
    await page.goto("/");
    await page.getByTestId("profile-trigger").click();
    await expect(page.getByTestId("upgrade-modal")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /google|sign in/i }).first()).toBeVisible();
    await context.close();
  });
});

test.describe("admin dashboard", () => {
  test("signed-out visitors get a sign-in prompt, non-admins get 403", async ({ browser }) => {
    const db = new MockDb();
    const out = await userPage(browser, db, null);
    await out.page.goto("/admin");
    await expect(out.page.getByTestId("admin-signin")).toBeVisible();
    await expect(out.page.getByTestId("admin-dashboard")).toHaveCount(0);
    await out.context.close();

    const eve = makeUser("eve@example.com", "Eve");
    db.addUser(eve);
    const reg = await userPage(browser, db, eve);
    await reg.page.goto("/admin");
    await expect(reg.page.getByTestId("admin-forbidden")).toBeVisible();
    await expect(reg.page.getByText(ADMIN_EMAIL)).toHaveCount(0);
    // no admin data was even requested
    expect(db.log.filter((l) => l.includes("subscription_requests") && l.startsWith("GET")).length).toBe(0);
    await reg.context.close();
  });

  test("an unconfirmed look-alike of the admin email is rejected", async ({ browser }) => {
    const db = new MockDb();
    const fake = makeUser("Darwin.Prayoga13@gmail.com", "Imposter", false);
    db.addUser(fake);
    const { context, page } = await userPage(browser, db, fake);
    await page.goto("/admin");
    await expect(page.getByTestId("admin-forbidden")).toBeVisible();
    await context.close();
  });

  test("full journey: user requests, uploads receipt, admin approves, user gets premium", async ({ browser }) => {
    const dan = makeUser("dan@example.com", "Dan Doe");
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const db = new MockDb().addUser(dan).addUser(admin);

    // user submits request + receipt
    const u = await userPage(browser, db, dan);
    await openDataTab(u.page);
    await u.page.getByTestId("upgrade-button").click();
    await fillRequest(u.page, { whatsapp: "+6281299990000" });
    await u.page.getByTestId("upgrade-submit").click();
    await expect(u.page.getByTestId("upgrade-success")).toBeVisible();
    await u.page.keyboard.press("Escape");
    await u.page.getByTestId("receipt-input").setInputFiles({ name: "r.png", mimeType: "image/png", buffer: PNG });
    await expect(u.page.getByTestId("request-status-badge")).toContainText(/review|received|submitted/i);

    // admin reviews
    const a = await userPage(browser, db, admin);
    await a.page.goto("/admin");
    await expect(a.page.getByTestId("admin-dashboard")).toBeVisible();
    await a.page.getByTestId("filter-receipt_submitted").click();
    const row = a.page.getByTestId("request-row").first();
    await expect(row).toContainText("Dan Doe");
    await expect(row).toContainText("+6281299990000");
    await expect(row.getByRole("link", { name: /\+6281299990000|whatsapp/i }).first()).toHaveAttribute("href", /wa\.me\/6281299990000/);

    const [popup] = await Promise.all([a.page.waitForEvent("popup"), row.getByTestId("view-receipt").click()]);
    await expect(popup).toHaveURL(/object\/sign\/receipts\//);
    await popup.close();

    await row.getByTestId("approve-button").click();
    await a.page.getByTestId("approve-note").fill("Paid via bank transfer");
    await a.page.getByTestId("confirm-approve").click();
    await expect.poll(() => db.requests[0].status).toBe("approved");
    expect(db.requests[0]).toMatchObject({ admin_note: "Paid via bank transfer", reviewed_by: ADMIN_EMAIL });
    expect(db.users.find((x) => x.uid === dan.id)).toMatchObject({ has_premium: true, storage_type: "cloud" });

    // users tab lists both and can revoke
    await a.page.getByRole("tab", { name: /users/i }).click();
    await expect(a.page.getByTestId("user-row").filter({ hasText: "dan@example.com" })).toContainText(/premium/i);

    // user sees premium after reload
    await u.page.reload();
    await u.page.getByTestId("profile-trigger").click();
    await u.page.getByRole("tab", { name: /data storage/i }).click();
    await expect(u.page.getByTestId("cloud-sync-toggle")).toBeVisible();
    await expect(u.page.getByTestId("upgrade-button")).toHaveCount(0);

    // admin revokes
    const userRow = a.page.getByTestId("user-row").filter({ hasText: "dan@example.com" });
    await userRow.getByTestId("toggle-premium").click();
    await a.page.getByTestId("confirm-premium").click();
    await expect.poll(() => db.users.find((x) => x.uid === dan.id)?.has_premium).toBe(false);

    await u.context.close();
    await a.context.close();
  });

  test("rejecting requires a note and the user sees it", async ({ browser }) => {
    const fay = makeUser("fay@example.com", "Fay Fox");
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const db = new MockDb().addUser(fay).addUser(admin);
    db.requests.push({ id: "req-1", uid: fay.id, name: "Fay Fox", email: "fay@example.com", whatsapp: "+6281200001111", status: "receipt_submitted", receipt_path: `${fay.id}/x.png`, receipt_submitted_at: new Date().toISOString(), admin_note: null, reviewed_by: null, reviewed_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    db.objects.set(`${fay.id}/x.png`, "binary");

    const a = await userPage(browser, db, admin);
    await a.page.goto("/admin");
    const row = a.page.getByTestId("request-row").first();
    await row.getByTestId("reject-button").click();
    await expect(a.page.getByTestId("confirm-reject")).toBeDisabled(); // a note is required
    expect(db.requests[0].status).toBe("receipt_submitted");
    await a.page.getByTestId("reject-note").fill("Receipt is unreadable, please resend");
    await a.page.getByTestId("confirm-reject").click();
    await expect.poll(() => db.requests[0].status).toBe("rejected");

    const u = await userPage(browser, db, fay);
    await openDataTab(u.page);
    await expect(u.page.getByTestId("request-status-card")).toContainText("Receipt is unreadable, please resend");
    await expect(u.page.getByTestId("request-again-button")).toBeVisible();
    await a.context.close();
    await u.context.close();
  });

  test("a failed admin action shows an error and keeps the row", async ({ browser }) => {
    const gus = makeUser("gus@example.com", "Gus");
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const db = new MockDb().addUser(gus).addUser(admin);
    db.requests.push({ id: "req-2", uid: gus.id, name: "Gus", email: "gus@example.com", whatsapp: "+6281200002222", status: "pending_payment", receipt_path: null, admin_note: null, created_at: new Date().toISOString() });
    const a = await userPage(browser, db, admin);
    await a.page.goto("/admin");
    const row = a.page.getByTestId("request-row").first();
    db.failNext = { match: /rpc\/admin_review_request/, status: 500, body: { message: "boom" } };
    await row.getByTestId("approve-button").click();
    await a.page.getByTestId("confirm-approve").click();
    await expect(a.page.getByText(/boom|failed|error/i).first()).toBeVisible();
    expect(db.requests[0].status).toBe("pending_payment");
    await a.context.close();
  });

  test("admin page works on a phone without horizontal scroll", async ({ browser }) => {
    const admin = makeUser(ADMIN_EMAIL, "Darwin");
    const db = new MockDb().addUser(admin);
    for (let i = 0; i < 4; i++) {
      db.requests.push({ id: `m${i}`, uid: admin.id, name: `Customer With A Fairly Long Name ${i}`, email: `a-very-long-email-address-${i}@example-company-domain.com`, whatsapp: "+6281234567890", status: "pending_payment", receipt_path: null, admin_note: null, created_at: new Date().toISOString() });
    }
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, locale: "en-US", serviceWorkers: "block" });
    await installMockSupabase(context, db, admin);
    const page = await context.newPage();
    await page.goto("/admin");
    await expect(page.getByTestId("admin-dashboard")).toBeVisible();
    await expect(page.getByTestId("request-row").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await context.close();
  });
});
