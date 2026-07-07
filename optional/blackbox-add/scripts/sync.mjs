#!/usr/bin/env node
// SessionStart hook. Two jobs:
//   1. Rebuild any blackboxed package whose source checksum or format
//      version no longer matches its BLACKBOX.md. Builder is idempotent.
//   2. Write a per-package `<pkg>/.claudeignore` so Read/Edit/Write/Grep
//      calls touching files inside a blackboxed package are blocked.
//      The rule is tagged with a "token-efficiency, not security" comment
//      so it cannot be confused with a security rule. The repo-root
//      `.claudeignore` blackbox fence (if any) is cleared by this sync.
//
// The registry is `<root>/.claude/blackbox.json` ({ packages: [...] }).

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const builder = join(here, "build-manifest.mjs");

const FENCE_BEGIN = "# BEGIN blackbox";
const FENCE_END = "# END blackbox";
const PKG_HEADER = [
  "# For blackbox token-efficiency, not security.",
  "# Managed by blackbox-add skill. Do not edit by hand.",
];

const findRoot = (start) => {
  let dir = resolve(start);
  while (true) {
    if (existsSync(join(dir, ".claude", "blackbox.json"))) return dir;
    const up = resolve(dir, "..");
    if (up === dir) return null;
    dir = up;
  }
};

// Clear any blackbox fence in root `.claudeignore` (legacy from older skill
// versions). Everything outside the fence is preserved verbatim.
const clearRootFence = (root) => {
  const path = join(root, ".claudeignore");
  if (!existsSync(path)) return false;
  const existing = readFileSync(path, "utf8");
  const lines = existing.split("\n");
  const beginIdx = lines.findIndex((l) => l.trim() === FENCE_BEGIN);
  const endIdx = lines.findIndex((l) => l.trim() === FENCE_END);
  if (beginIdx === -1 || endIdx === -1 || endIdx <= beginIdx) return false;
  const head = lines.slice(0, beginIdx);
  const tail = lines.slice(endIdx + 1);
  while (head.length && head[head.length - 1].trim() === "") head.pop();
  const tailJoined = tail.join("\n").trimStart();
  const next = (head.length ? head.join("\n") + "\n" : "") +
    (tailJoined ? tailJoined : "");
  if (next === existing) return false;
  writeFileSync(path, next);
  return true;
};

// Write per-package `.claudeignore`. Each line is tagged with the
// token-efficiency comment so reviewers cannot confuse it with a
// security rule. The rule itself is the package path + BLACKBOX.md
// exception — the same shape the block-secrets hook matches via
// substring on the file path.
const syncPkgIgnore = (root, pkg) => {
  const path = join(root, pkg, ".claudeignore");
  const block = [
    ...PKG_HEADER,
    `${pkg}/`,
    `!${pkg}/BLACKBOX.md`,
    "",
  ].join("\n");
  const existing = existsSync(path) ? readFileSync(path, "utf8") : "";
  if (existing === block) return false;
  writeFileSync(path, block);
  return true;
};

const root = findRoot(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
if (!root) process.exit(0);

const { packages = [] } = JSON.parse(
  readFileSync(join(root, ".claude", "blackbox.json"), "utf8"),
);

for (const rel of packages) {
  const pkgDir = join(root, rel);
  if (!existsSync(pkgDir)) continue;
  const out = execFileSync("node", [builder, pkgDir], {
    encoding: "utf8",
  }).trim();
  if (out) console.error(`[blackbox] rebuilt ${rel}/BLACKBOX.md`);
  if (syncPkgIgnore(root, rel)) {
    console.error(`[blackbox] wrote ${rel}/.claudeignore`);
  }
}

if (clearRootFence(root)) {
  console.error(`[blackbox] cleared legacy fence in root .claudeignore`);
}
