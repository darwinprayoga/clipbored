import { defineConfig } from "@playwright/test";

// Generates store screenshots and marketing images from the real app:
//   npx playwright test -c playwright.images.config.ts
const PORT = 3100;

export default defineConfig({
  testDir: "./scripts/images",
  testMatch: /.*\.gen\.ts/,
  timeout: 180_000,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results/images",
  use: { baseURL: `http://localhost:${PORT}`, locale: "en-US", serviceWorkers: "block" },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
