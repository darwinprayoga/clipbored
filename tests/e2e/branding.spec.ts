import { expect, test } from "@playwright/test";
import { openApp } from "./helpers";

test.describe("branding", () => {
  test("the info drawer points to PRIONATION.io and carries no legacy links", async ({ page }) => {
    await openApp(page);
    await expect(page.getByText("BETA", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: /about clipbored/i }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();

    await expect(drawer.getByRole("img", { name: "PRIONATION.io" })).toBeVisible();
    await expect(drawer.getByTestId("info-developer-link")).toHaveAttribute("href", "https://www.prionation.io/en");
    await expect(drawer.getByTestId("info-about-link")).toHaveAttribute("href", "https://www.prionation.io/en");
    await expect(drawer.getByTestId("info-book-meeting")).toHaveAttribute(
      "href",
      "https://www.prionation.io/en#engage?tab=meet",
    );

    await expect(drawer.getByText(/beta/i)).toHaveCount(0);
    await expect(drawer.getByText(/prayoga/i)).toHaveCount(0);
    await expect(drawer.locator('a[href*="discord"], a[href*="whatsapp"], a[href*="wa.me"], a[href*="clipbo.red"]')).toHaveCount(0);
  });

  test("share metadata uses the new thumbnail and domain", async ({ page, request }) => {
    await page.goto("/");
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toContain("/opengraph-image.jpg");
    expect(og).not.toContain("prayoga");
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /opengraph-image\.jpg/);
    expect((await request.get("/opengraph-image.jpg")).status()).toBe(200);
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
    expect(await (await request.get("/robots.txt")).text()).toContain("sitemap.xml");
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
  });
});
