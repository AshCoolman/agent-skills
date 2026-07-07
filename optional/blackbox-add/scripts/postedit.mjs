#!/usr/bin/env node
// PostToolUse hook. After Edit / Write / MultiEdit / NotebookEdit, if the
// edited path lands inside an OPEN blackboxed package AND the edited file
// could affect the public contract, rebuild that package's BLACKBOX.md.
//
// "Contract-affecting" = README*, package.json, any file under examples/,
// any file under docs/, or any file reachable by the public-exports chase
// (computed by reading current package.json + walking re-exports). All
// other source edits inside the OPEN package are ignored — the manifest
// describes the contract, not internals.
//
// Debounce: each package gets a marker file at
// `<root>/.claude/.blackbox-postedit-<slug>`. Rebuild fires only if the
// marker mtime is older than DEBOUNCE_MS or absent. Refresh marker after
// each rebuild.

import {
  readFileSync,
  existsSync,
  statSync,
  utimesSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const builder = join(here, "build-manifest.mjs");

const DEBOUNCE_MS = 500;

const findRoot = (start) => {
  let dir = resolve(start);
  while (true) {
    if (existsSync(join(dir, ".claude", "blackbox.json"))) return dir;
    const up = resolve(dir, "..");
    if (up === dir) return null;
    dir = up;
  }
};

const isInside = (parent, child) => {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !rel.startsWith("/"));
};

const readStdin = () =>
  new Promise((res) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => res(data));
  });

const targetPaths = (input) => {
  const inp = input?.tool_input ?? {};
  const out = [];
  for (const k of ["file_path", "notebook_path", "path"]) {
    if (typeof inp[k] === "string") out.push(inp[k]);
  }
  // MultiEdit carries `edits[]` but the top-level `file_path` covers it.
  return out;
};

// Cheap heuristic: a file is contract-affecting if it sits at one of these
// locations relative to its package root. We do not run the full chase
// here — re-export graphs change rarely, and the builder itself runs the
// chase. False positives just cost an idempotent rebuild (no-op write).
const isContractAffecting = (relPath) => {
  if (/^readme/i.test(relPath)) return true;
  if (relPath === "package.json") return true;
  if (relPath.startsWith("examples/")) return true;
  if (relPath.startsWith("docs/")) return true;
  // Any TS/JS/D.TS file under src/ — the chase will decide whether it
  // ends up inlined; we just trigger the rebuild.
  if (/^src\//.test(relPath) && /\.[cm]?[jt]sx?$/.test(relPath)) return true;
  if (/^index\.[cm]?[jt]sx?$/.test(relPath)) return true;
  if (/\.d\.ts$/.test(relPath)) return true;
  return false;
};

const markerPath = (root, pkgRel) => {
  const dir = join(root, ".claude");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const slug = pkgRel.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return join(dir, `.blackbox-postedit-${slug}`);
};

const recentlyRebuilt = (marker) => {
  if (!existsSync(marker)) return false;
  const age = Date.now() - statSync(marker).mtimeMs;
  return age < DEBOUNCE_MS;
};

const touch = (marker) => {
  const now = new Date();
  if (!existsSync(marker)) writeFileSync(marker, "");
  utimesSync(marker, now, now);
};

const main = async () => {
  const input = JSON.parse((await readStdin()) || "{}");
  const paths = targetPaths(input);
  if (!paths.length) process.exit(0);

  const sessionRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const root = findRoot(sessionRoot);
  if (!root) process.exit(0);

  const { packages = [] } = JSON.parse(
    readFileSync(join(root, ".claude", "blackbox.json"), "utf8"),
  );
  if (!packages.length) process.exit(0);

  const open = new Set(
    (process.env.BLACKBOX_OPEN ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

  const toRebuild = new Set();

  for (const raw of paths) {
    const target = resolve(sessionRoot, raw);
    for (const pkgRel of packages) {
      const pkgDir = resolve(root, pkgRel);
      if (!isInside(pkgDir, target)) continue;

      // Only act when the package is OPEN — closed packages cannot be
      // edited via Claude (guard blocks them) but a human edit + Claude
      // restart would catch up at SessionStart anyway.
      const isOpen =
        open.has(pkgRel) ||
        (isInside(pkgDir, sessionRoot) && sessionRoot !== root);
      if (!isOpen) continue;

      const relInPkg = relative(pkgDir, target);
      if (!isContractAffecting(relInPkg)) continue;

      toRebuild.add(pkgRel);
    }
  }

  for (const pkgRel of toRebuild) {
    const marker = markerPath(root, pkgRel);
    if (recentlyRebuilt(marker)) continue;
    const pkgDir = join(root, pkgRel);
    try {
      const out = execFileSync("node", [builder, pkgDir], {
        encoding: "utf8",
      }).trim();
      if (out) console.error(`[blackbox] rebuilt ${pkgRel}/BLACKBOX.md (postedit)`);
    } catch (err) {
      console.error(`[blackbox] postedit rebuild failed for ${pkgRel}: ${err.message}`);
    }
    touch(marker);
  }
};

main();
