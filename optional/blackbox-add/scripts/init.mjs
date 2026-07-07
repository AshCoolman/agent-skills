#!/usr/bin/env node
// Bootstrap a repository for blackbox use. Idempotent — safe to re-run on
// every skill update to pull new versions of the vendored scripts.
//
// What it does, in order:
//   1. Resolve target root (CLI arg, else cwd).
//   2. Copy guard.mjs / sync.mjs / postedit.mjs / build-manifest.mjs from
//      this skill into <root>/.claude/scripts/blackbox/.
//   3. Merge <root>/.claude/settings.json — adds the three hook bindings
//      (PreToolUse, PostToolUse, SessionStart) using $CLAUDE_PROJECT_DIR
//      paths. Existing hooks in the file are preserved; duplicate bindings
//      (same command) are deduped.
//   4. Ensure <root>/.claude/blackbox.json exists with { packages: [] }.
//   5. Ensure <root>/.gitignore covers the postedit debounce markers
//      (`.claude/.blackbox-postedit-*`).
//   6. Run sync.mjs once to materialise BLACKBOX.md(s) and .claudeignore.
//
// Usage: init.mjs [<repo-root>]
//   If omitted, uses process.cwd().

import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  statSync,
} from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));

const SCRIPTS = [
  "guard.mjs",
  "sync.mjs",
  "postedit.mjs",
  "build-manifest.mjs",
];

const HOOK_BINDINGS = {
  PreToolUse: {
    matcher: "Read|Edit|Write|MultiEdit|NotebookEdit|Grep|Glob",
    command:
      'node "$CLAUDE_PROJECT_DIR/.claude/scripts/blackbox/guard.mjs"',
  },
  PostToolUse: {
    matcher: "Edit|Write|MultiEdit|NotebookEdit",
    command:
      'node "$CLAUDE_PROJECT_DIR/.claude/scripts/blackbox/postedit.mjs"',
  },
  SessionStart: {
    matcher: undefined,
    command:
      'node "$CLAUDE_PROJECT_DIR/.claude/scripts/blackbox/sync.mjs"',
  },
};

const GITIGNORE_LINES = [
  "# blackbox postedit debounce markers",
  ".claude/.blackbox-postedit-*",
];

const ensureDir = (d) => {
  if (!existsSync(d)) mkdirSync(d, { recursive: true });
};

const copyScripts = (root) => {
  const dst = join(root, ".claude", "scripts", "blackbox");
  ensureDir(dst);
  const changed = [];
  for (const name of SCRIPTS) {
    const src = join(here, name);
    const out = join(dst, name);
    const before = existsSync(out) ? readFileSync(out, "utf8") : null;
    const after = readFileSync(src, "utf8");
    if (before !== after) {
      copyFileSync(src, out);
      changed.push(name);
    }
  }
  return changed;
};

// Insert one hook binding into a parsed settings object. Idempotent: a
// binding with the same command in the same event bucket is deduped. Other
// existing hooks (different commands, matchers, or events) are left alone.
const upsertHook = (settings, event, { matcher, command }) => {
  settings.hooks ??= {};
  settings.hooks[event] ??= [];
  const bucket = settings.hooks[event];

  // Search for an existing entry with the same matcher.
  let entry = bucket.find((e) => (e.matcher ?? null) === (matcher ?? null));
  if (!entry) {
    entry = matcher ? { matcher, hooks: [] } : { hooks: [] };
    bucket.push(entry);
  }
  entry.hooks ??= [];
  const exists = entry.hooks.some(
    (h) => h?.type === "command" && h?.command === command,
  );
  if (exists) return false;
  entry.hooks.push({ type: "command", command });
  return true;
};

const mergeSettings = (root) => {
  const path = join(root, ".claude", "settings.json");
  ensureDir(dirname(path));
  const before = existsSync(path) ? readFileSync(path, "utf8") : "{}";
  const settings = JSON.parse(before || "{}");
  let mutated = false;
  for (const [event, binding] of Object.entries(HOOK_BINDINGS)) {
    if (upsertHook(settings, event, binding)) mutated = true;
  }
  if (!mutated) return false;
  writeFileSync(path, JSON.stringify(settings, null, 2) + "\n");
  return true;
};

const ensureRegistry = (root) => {
  const path = join(root, ".claude", "blackbox.json");
  ensureDir(dirname(path));
  if (existsSync(path)) return false;
  writeFileSync(path, JSON.stringify({ packages: [] }, null, 2) + "\n");
  return true;
};

const ensureGitignore = (root) => {
  const path = join(root, ".gitignore");
  const existing = existsSync(path) ? readFileSync(path, "utf8") : "";
  const needed = GITIGNORE_LINES.filter((l) => {
    if (l.startsWith("#")) return false;
    return !existing.split("\n").some((line) => line.trim() === l);
  });
  if (!needed.length) return false;
  const head = existing.endsWith("\n") || existing === "" ? existing : existing + "\n";
  const block = GITIGNORE_LINES.join("\n") + "\n";
  writeFileSync(path, head + (existing ? "\n" : "") + block);
  return true;
};

const root = resolve(process.argv[2] ?? process.cwd());
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`init: not a directory: ${root}`);
  process.exit(1);
}

const copied = copyScripts(root);
const settingsChanged = mergeSettings(root);
const registryCreated = ensureRegistry(root);
const gitignoreChanged = ensureGitignore(root);

console.error(`[blackbox] init root=${root}`);
console.error(`[blackbox]   scripts: ${copied.length ? copied.join(", ") : "up to date"}`);
console.error(`[blackbox]   settings.json: ${settingsChanged ? "updated" : "up to date"}`);
console.error(`[blackbox]   blackbox.json: ${registryCreated ? "created" : "present"}`);
console.error(`[blackbox]   .gitignore: ${gitignoreChanged ? "updated" : "up to date"}`);

// Initial sync — materialise BLACKBOX.md(s) and .claudeignore.
try {
  execFileSync("node", [join(root, ".claude/scripts/blackbox/sync.mjs")], {
    stdio: "inherit",
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
} catch (err) {
  console.error(`[blackbox] initial sync failed: ${err.message}`);
  process.exit(1);
}
