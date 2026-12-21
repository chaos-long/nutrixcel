import { defineConfig } from "@playwright/test";

const port = Number(process.env.NX_TEST_PORT || 3107);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error("NX_TEST_PORT must be an integer between 1024 and 65535.");
}
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/setup.ts",
  forbidOnly: true,
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    viewport: { width: 1440, height: 900 },
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${port}`,
    url: `${baseURL}/api/analyze-dish`,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    env: { AI_PROVIDER: "demo", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
