import { defineConfig, devices } from "@playwright/test";
import { apiPort, origin, tlsPort, webEnv } from "./made-up";

// Runs the production build on this machine with a stand-in API: nothing reaches the live service.
export default defineConfig({
  testDir: ".",
  testMatch: "*.e2e.ts",
  outputDir: "../test-results",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: origin,
    ignoreHTTPSErrors: true,
    launchOptions: { args: ["--host-resolver-rules=MAP accounts.test 127.0.0.1"] },
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npm run build && node e2e/stand-ins.mjs ${tlsPort} ${apiPort}`,
    cwd: "..",
    url: `https://127.0.0.1:${tlsPort}/login`,
    ignoreHTTPSErrors: true,
    timeout: 240_000,
    reuseExistingServer: false,
    env: { ...webEnv(), NODE_ENV: "production" },
  },
});
