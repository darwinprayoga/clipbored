import { defineConfig } from "@playwright/test";

// Loads the built browser extension in Chromium and drives its popup:
//   node extension/build.mjs && npx playwright test -c playwright.extension.config.ts
export default defineConfig({
  testDir: "./extension/test",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results/extension",
});
