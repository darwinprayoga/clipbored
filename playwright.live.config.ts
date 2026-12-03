import { defineConfig, devices } from "@playwright/test";

// Smoke tests against the deployed site (no local server, no mocks).
const LIVE_URL = process.env.LIVE_URL ?? "https://clip.prionation.io";

export default defineConfig({
  testDir: "./tests/live",
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    baseURL: LIVE_URL,
    locale: "en-US",
    // Start as a returning visitor, past the first-visit dialog
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(LIVE_URL).origin,
          localStorage: [
            { name: "onboardingDone", value: "true" },
            { name: "loginNudgeSnoozedUntil", value: "32503680000000" },
          ],
        },
      ],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "iphone", use: { ...devices["iPhone 14"] } },
  ],
});
