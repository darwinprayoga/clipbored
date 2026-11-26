import { defineConfig, devices } from "@playwright/test";

// Smoke tests against the deployed site (no local server, no mocks).
export default defineConfig({
  testDir: "./tests/live",
  timeout: 45_000,
  reporter: [["list"]],
  use: { baseURL: process.env.LIVE_URL ?? "https://clip.prionation.io", locale: "en-US" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "iphone", use: { ...devices["iPhone 14"] } },
  ],
});
