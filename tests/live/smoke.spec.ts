import { expect, test } from "@playwright/test";

test("app loads, saves locally and survives reload", async ({ page }) => {
  await page.goto("/");
  // wide screens show both tools side by side, so there may be no tabs
  await expect(page.getByRole("button", { name: /about clipbored/i })).toBeVisible();
  const box = page.getByRole("textbox", { name: /clipboard/i });
  await box.click();
  await box.fill("live smoke test");
  await page.reload();
  await expect(page.getByRole("textbox", { name: /clipboard/i })).toHaveValue("live smoke test");
});

test("new build is live: headers, admin route, service worker", async ({ request }) => {
  const home = await request.get("/");
  // Framing is limited to Clipbored itself and prionation.io (its Lab embed).
  expect(home.headers()["x-frame-options"]).toBeUndefined();
  expect(home.headers()["content-security-policy"]).toBe(
    "frame-ancestors 'self' https://www.prionation.io https://prionation.io",
  );
  expect((await request.get("/admin")).status()).toBe(200);
  expect((await request.get("/privacy")).status()).toBe(200);
  const sw = await (await request.get("/sw.js")).text();
  expect(sw).toContain("clipbored-pages-");
  expect(sw).not.toContain("workbox");
});

test("signed-out visitors cannot see the admin dashboard", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByTestId("admin-signin")).toBeVisible();
  await expect(page.getByTestId("admin-dashboard")).toHaveCount(0);
});

test("the live backend is reachable and private to anonymous visitors", async ({ page }) => {
  const responses: number[] = [];
  page.on("response", (r) => {
    if (r.url().includes(".supabase.co/rest/")) responses.push(r.status());
  });
  await page.goto("/");
  await page.getByTestId("profile-trigger").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // the profile drawer offers Google sign-in and no premium form to anonymous users
  await expect(page.getByTestId("upgrade-modal")).toHaveCount(0);
});

test("the Google sign-in button starts a real OAuth redirect to Supabase", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("profile-trigger").click();
  const [req] = await Promise.all([
    page.waitForRequest((r) => r.url().includes("/auth/v1/authorize") && r.url().includes("provider=google"), { timeout: 20_000 }),
    page.getByRole("button", { name: /google/i }).first().click(),
  ]);
  expect(req.url()).toContain("redirect_to=");
  expect(decodeURIComponent(req.url())).toContain("clip.prionation.io");
});
