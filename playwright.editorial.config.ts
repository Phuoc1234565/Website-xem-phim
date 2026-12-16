import { defineConfig } from "@playwright/test";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
const app = "http://127.0.0.1:3257";
const fixture = "http://127.0.0.1:3258";
const password = (process.env.EDITORIAL_TEST_PASSWORD ??=
  randomBytes(18).toString("hex"));
const gateway = randomBytes(32).toString("hex");
const storage = join(
  tmpdir(),
  "gd4-fixture-" + randomBytes(10).toString("hex"),
);
export default defineConfig({
  testDir: "./tests/editorial",
  outputDir: "./test-results/editorial",
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 180000,
  expect: { timeout: 15000 },
  use: {
    baseURL: app,
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1280, height: 860 },
  },
  webServer: [
    {
      command: "node tests/account/fixture.mjs",
      url: fixture + "/health",
      reuseExistingServer: false,
      env: {
        EDITORIAL_FIXTURE: "1",
        EDITORIAL_TEST_CONTROLS: "1",
        EDITORIAL_MEDIA_DIR: storage,
        EDITORIAL_GATEWAY: gateway,
        EDITORIAL_TEST_PASSWORD: password,
      },
    },
    {
      command:
        (process.env.EDITORIAL_REUSE_BUILD === "1" ? "" : "npm run build && ") +
        "npm run start -- --hostname 127.0.0.1 --port 3257",
      url: app,
      reuseExistingServer: false,
      timeout: 240000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: fixture,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          "sb_publishable_local_contract_fixture",
        EDITORIAL_ENABLED: "true",
        COMMUNITY_ENABLED: "true",
        EDITORIAL_MEDIA_DIR: storage,
        EDITORIAL_GATEWAY: gateway,
      },
    },
  ],
});
