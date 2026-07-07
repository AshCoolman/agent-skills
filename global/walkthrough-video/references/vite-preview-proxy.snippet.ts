// SNIPPET — share one proxy table between `vite dev` and `vite preview`.
//
// Why: recording against the production build (see template.video.preview.config.ts)
// serves dist/ through `vite preview`, which does NOT inherit `server.proxy`. The
// built app's backend calls 404 unless preview gets its own proxy. Extract the
// table to a shared const and hand it to both blocks so dev and preview reach the
// same backends.
//
// Drop this shape into the project's vite.config.ts (keep your existing plugins,
// resolve aliases, optimizeDeps).

import path from "path";
import { defineConfig, type ProxyOptions } from "vite";

// Proxy targets are env-driven so the same config serves dev (defaults) and the
// e2e recording (Playwright overrides the env per playwright.video*.config.ts).
const proxy: Record<string, ProxyOptions> = {
  "/api": {
    target: process.env.ADMIN_PROXY_TARGET || "http://localhost:<dev-port>",
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/api/, "/<upstream-base>"),
  },
  // ...one entry per proxied backend route...
};

export default defineConfig({
  // plugins, resolve, optimizeDeps: unchanged
  server: { port: 3001, proxy },
  preview: { port: 3001, proxy }, // vite preview ignores server.proxy — repeat it here
  // path import kept so resolve aliases can use path.resolve(__dirname, ...)
});

void path;
