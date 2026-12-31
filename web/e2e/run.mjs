// Browser workflow tests: gets Chromium when it is missing, then runs Playwright. Part of `npm test`, so CI runs it.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const cli = join(
  dirname(createRequire(import.meta.url).resolve("@playwright/test/package.json")),
  "cli.js",
);
function playwright(...args) {
  // Other projects on the machine keep their browsers in the shared cache.
  const { status } = spawnSync(process.execPath, [cli, ...args], {
    stdio: "inherit",
    env: { ...process.env, PLAYWRIGHT_SKIP_BROWSER_GC: "1" },
  });
  if (status !== 0) process.exit(status ?? 1);
}
playwright("install", "--only-shell", "chromium");
playwright("test", "--config", "e2e/playwright.config.ts", ...process.argv.slice(2));
