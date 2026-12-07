import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:3417";
const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 2,
  timeout: 35000,
  use: {
    baseURL,
    trace: "retain-on-failure",
    timezoneId: "America/Los_Angeles",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        channel,
        viewport: { width: 1366, height: 900 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], defaultBrowserType: "chromium", channel },
    },
  ],
  webServer: process.env.PREVIEW_URL
    ? undefined
    : {
        command: "npm run start -- --port 3417",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60000,
      },
});
