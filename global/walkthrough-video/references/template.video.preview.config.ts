// TEMPLATE — record the walkthrough against the PRODUCTION BUILD (vite preview)
// instead of the dev server. Copy to the project root as
// `playwright.video.preview.config.ts`.
//
// Use this when:
//   - the dev server is unusable (e.g. a Vite dep-optimizer bug white-screens
//     `vite dev` while the production build is clean — proven on data-config-app
//     under Vite 8.0.16, an @mui/@emotion chunk-split bug), or
//   - you want the recording to reflect the minified app that actually ships.
//
//   npx playwright test -c playwright.video.preview.config.ts e2e/<flow>.video.spec.ts
//
// Spreads the normal video config and overrides ONLY webServer: build the app,
// then serve dist/ via `vite preview`.
//
// GOTCHA (the bug this exists to dodge): `vite preview` does NOT inherit
// `server.proxy` from vite.config.ts. The built app's backend calls 404 unless
// you mirror the proxy table into a `preview.proxy` block — see the
// vite-preview-proxy.snippet.ts sibling.

import { defineConfig } from "@playwright/test";
import video from "./playwright.video.config";

// eslint-disable-next-line no-restricted-exports -- Playwright requires a default-export config
export default defineConfig({
  ...video,
  webServer: {
    // Swap `pnpm` for the project's package manager. --strictPort fails loudly
    // instead of silently drifting to another port the spec's baseURL misses.
    command: "pnpm build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: false,
    // build (tens of seconds) + preview startup; generous so a cold build fits.
    timeout: 180_000,
    env: {
      // Same proxy targets the dev recording uses; point at the e2e sandbox.
      ADMIN_PROXY_TARGET: "http://localhost:<e2e-port>",
      // ...one per proxied backend...
    },
  },
});
