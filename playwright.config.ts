import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results/e2e",
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 35000,
  use: {
    baseURL: "http://127.0.0.1:3147",
    viewport: { width: 1280, height: 860 },
    channel: process.env.PW_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3147",
    url: "http://127.0.0.1:3147",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
