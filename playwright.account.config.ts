import { defineConfig } from "@playwright/test";
const app = "http://127.0.0.1:3257";
export default defineConfig({
  testDir: "./tests/account",
  outputDir: "./test-results/account",
  forbidOnly: !!process.env.CI,
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 120000,
  use: {
    baseURL: app,
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 390, height: 844 },
  },
  webServer: [
    {
      command: "node tests/account/fixture.mjs",
      env: { EDITORIAL_FIXTURE: "0" },
      url: "http://127.0.0.1:3258/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3257",
      url: app,
      timeout: 240000,
      reuseExistingServer: false,
      env: {
        EDITORIAL_ENABLED: "false",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3258",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          "sb_publishable_local_contract_fixture",
      },
    },
  ],
});
