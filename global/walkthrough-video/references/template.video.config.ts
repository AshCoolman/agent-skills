// TEMPLATE — on-demand config for narrated walkthrough recordings, split from CI.
//
// Copy to the project root as `playwright.video.config.ts`, then adjust the two
// project-specific spots flagged below. It spreads the base playwright.config.ts
// and overrides only what a recording needs:
//   1. match the *.video.spec.ts files (the base config ignores them via
//      testIgnore), and
//   2. point the chromium project's testDir back at ./e2e — a BDD base config
//      often resolves testDir to a generated dir (.features-gen) that holds no
//      hand-written video specs.
//
//   npx playwright test -c playwright.video.config.ts
//   npx playwright test -c playwright.video.config.ts e2e/<flow>.video.spec.ts
//
// Pair with `testIgnore: "**/*.video.spec.ts"` in the base config so the heavy
// recording specs never run in the fast CI suite. testIgnore blocks even an
// explicitly-named file, which is exactly why recording needs its own config.

import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// eslint-disable-next-line no-restricted-exports -- Playwright requires a default-export config
export default defineConfig({
  ...base,
  testMatch: "**/*.video.spec.ts",
  // Undo a base `testIgnore: "**/*.video.spec.ts"` if the base config uses one;
  // harmless (no-op) if it instead excludes video specs via testDir. Without
  // this, a base testIgnore would still exclude the very specs we want here.
  testIgnore: undefined,
  projects: [
    {
      name: "chromium",
      testDir: "./e2e",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  // ── OPTIONAL (delete if the recording runs against the same backend as dev) ──
  // If recordings must hit an isolated/seeded backend (a clean-slate e2e sandbox
  // so the spec can use readable names with no UNIQUE collisions), override
  // webServer.env here. The base config's env is replaced WHOLESALE on spread,
  // so every var the dev proxy needs must be repeated:
  //
  //   import base, { webServerBase } from "./playwright.config";
  //   webServer: {
  //     ...webServerBase,
  //     env: {
  //       ADMIN_PROXY_TARGET: "http://localhost:<e2e-port>",
  //       // ...one per proxied backend...
  //     },
  //   },
  //
  // If the recording exercises a service the base config does not require (e.g. a
  // live gateway), gate it in globalSetup: set process.env.<REQUIRE_FLAG> = "1"
  // at THIS module's top level so setup fails fast before any browser opens,
  // instead of dying in a deep Playwright timeout mid-recording.
});
