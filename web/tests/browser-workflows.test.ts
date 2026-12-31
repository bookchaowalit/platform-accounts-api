import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

// CI measures coverage by calling vitest directly, so the browser tests are started from here.
it("the browser workflows pass", { timeout: 600_000 }, () => {
  const env = { ...process.env, NODE_ENV: "production" as const, VITEST: undefined };
  const run = spawnSync(process.execPath, ["e2e/run.mjs"], {
    stdio: "inherit",
    env,
    timeout: 540_000,
  });
  expect(run.status).toBe(0);
});
