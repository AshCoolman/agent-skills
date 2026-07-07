#!/usr/bin/env node
// PreToolUse hook. Denies access to blackboxed package source and redirects
// the agent to <pkg>/BLACKBOX.md. Covers Read, Edit, Write, MultiEdit,
// NotebookEdit, Grep, and Glob (when their path arg points inside a
// blackboxed package). A package is "open" (skipped) when BLACKBOX_OPEN
// names it, or when the session root is inside it.

import { readFileSync, existsSync } from "node:fs";
import { join, resolve, relative } from "node:path";

const MANIFEST = "BLACKBOX.md";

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
  return rel === "" || !rel.startsWith("..");
};

const readStdin = () =>
  new Promise((res) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => res(data));
  });

const allow = () => process.exit(0);

const deny = (reason) => {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
};

const targetPath = (input) =>
  input?.tool_input?.file_path ??
  input?.tool_input?.notebook_path ??
  input?.tool_input?.path ??
  null;

const main = async () => {
  const input = JSON.parse((await readStdin()) || "{}");
  const raw = targetPath(input);
  if (!raw) allow();

  const sessionRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const target = resolve(sessionRoot, raw);

  const root = findRoot(sessionRoot);
  if (!root) allow();

  const { packages = [] } = JSON.parse(
    readFileSync(join(root, ".claude", "blackbox.json"), "utf8"),
  );

  const open = new Set(
    (process.env.BLACKBOX_OPEN ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

  for (const rel of packages) {
    const pkgDir = resolve(root, rel);
    if (!isInside(pkgDir, target)) continue;
    if (target === join(pkgDir, MANIFEST)) allow();
    if (open.has(rel)) allow();
    if (isInside(pkgDir, sessionRoot) && sessionRoot !== root) allow();
    deny(
      `${rel} is a blackboxed package — its source is not readable. ` +
        `Read ${rel}/${MANIFEST} for its file tree, README, and public API. ` +
        `To develop it: launch claude from inside ${rel}, or run ` +
        `BLACKBOX_OPEN=${rel} claude.`,
    );
  }
  allow();
};

main();
