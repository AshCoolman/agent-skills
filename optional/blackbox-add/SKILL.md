---
name: blackbox-add
author: Ash Coolman
version: 1.0.0
description: Turn a monorepo package into a black box for Claude Code — its source becomes unreadable, replaced by a generated BLACKBOX.md manifest (file tree + README + recursively-resolved typed public API + examples/). Source reads/edits are denied with a redirect to the manifest. Use this whenever the user wants to hide a package's internals, stop the agent reading or editing a package's code, expose only a package's public contract, or "blackbox" / "encapsulate" a package. Also use when the user wants the manifest to auto-rebuild on edit, or wants to develop a blackboxed package directly.
---

# blackbox-add

Makes a package opaque to Claude Code. Consumers see only `<pkg>/BLACKBOX.md`
(file tree, README, recursively-chased typed surface, examples). Source
reads/edits are denied with a redirect to the manifest. A package is
"opened" — fully readable/editable — when you are developing it.

## Where the scripts live

The skill ships four runtime scripts. At install time they are **vendored
into the target repo** at `<root>/.claude/scripts/blackbox/`. Hook
bindings in `settings.json` reference them via `$CLAUDE_PROJECT_DIR`, not
`$HOME` — so every engineer who clones the repo has the scripts on disk
and the hooks fire without per-machine setup. See
[docs/adr/0003-vendor-scripts-into-repo.md](docs/adr/0003-vendor-scripts-into-repo.md).

Skill update workflow: when this skill changes, re-run
`node ~/.claude/skills/blackbox-add/scripts/init.mjs <repo>` to
copy the new versions of the runtime scripts into the repo. Commit the
diff so teammates get the update.

## Mechanism

- `scripts/build-manifest.mjs <pkg>` — scans a package, writes `BLACKBOX.md`
  with a `<!-- checksum: … format: N -->` header. Idempotent: skips the
  write when both checksum and format are unchanged. A bump to
  `FORMAT_VERSION` in the builder forces every blackboxed package to
  rebuild on next session, even when source is unchanged.
- `scripts/sync.mjs` — wired as a **SessionStart** hook. Two jobs:
  rebuild any package whose checksum / format drifted, and write a
  per-package `<pkg>/.claudeignore` so Read/Edit/Write/Grep/Glob calls
  touching files inside a blackboxed package are blocked by the
  `block-secrets.sh` hook. Each per-package file is headed
  `# For blackbox token-efficiency, not security.` so reviewers cannot
  confuse it with a security rule. Any legacy
  `# BEGIN blackbox` / `# END blackbox` fence in the repo-root
  `.claudeignore` is cleared on sync.
- `scripts/postedit.mjs` — wired as a **PostToolUse** hook on Edit /
  Write / MultiEdit / NotebookEdit. When an edit lands on a
  contract-affecting file (`README*`, `package.json`, `examples/**`,
  `docs/**`, `src/**.{ts,tsx,js,jsx,mjs,cjs}`, `*.d.ts`) inside an OPEN
  blackboxed package, the manifest rebuilds. 500ms debounce per package.
  Internal-only edits (e.g. `src/internal/scratch.md`) skip the rebuild.
- `scripts/guard.mjs` — **PreToolUse** hook matching
  `Read|Edit|Write|MultiEdit|NotebookEdit|Grep|Glob`. Denies access to
  blackboxed source (any tool whose path arg lands inside the package)
  and redirects to `BLACKBOX.md`. Grep/Glob calls without an explicit
  `path` are handled by the `.claudeignore` block written by `sync.mjs`.
- `.claude/blackbox.json` — registry: `{ "packages": ["packages/foo", …] }`.

A package is OPEN (guard + postedit treat it as live) when either:
- `BLACKBOX_OPEN` env var contains its registry path
  (`BLACKBOX_OPEN=packages/foo claude`, comma-separated for multiple), or
- the Claude Code session root is inside that package
  (`cd packages/foo && claude`).

`BLACKBOX_OPEN` is read at hook-process startup; toggling mid-session
requires restarting `claude`.

## Manifest contents

Each `BLACKBOX.md` carries, in order:

1. **Header** — `<!-- checksum: … format: N -->` followed by package
   name, generated timestamp, package version.
2. **Structure** — file tree from `git ls-files` (or filesystem walk),
   minus test files and `node_modules/`/`dist/`/etc.
3. **README** — pasted verbatim under `## README — <path>`.
4. **docs/** — every `docs/*.md` pasted under `## docs/<name> — <path>`.
5. **Public API** — recursive re-export chase starting at each
   `package.json` `exports` entry. Prefers `.d.ts`, falls back to `.ts`
   source. Each visited file is inlined once, deduped by absolute path.
   The chase **stops at the package boundary** — cross-package imports
   and `node_modules` are never followed. For JS-only packages with no
   `.d.ts`, the builder attempts
   `tsc --allowJs --declaration --emitDeclarationOnly` into a temp dir
   and inlines the emitted declarations. If tsc is unavailable or
   errors, the typed section is omitted with a warning.
6. **Examples** — every file under `examples/` (`.ts`, `.tsx`, `.js`,
   `.jsx`, `.mjs`, `.cjs`, `.md`) pasted under `## Examples`. Tests
   (`*.test.*`, `*.spec.*`, `__tests__/`, `__mocks__/`) are **not**
   exposed — they remain hidden as source. See
   [docs/adr/0002-examples-dir-as-contract.md](docs/adr/0002-examples-dir-as-contract.md).

## Thin-contract warnings

The builder emits stderr warnings (non-fatal) when:
- README has fewer than 30 non-blank, non-heading body lines, OR
- README has no tagged fenced code blocks (` ```ts `, ` ```js `, …) AND
  no `examples/` directory.

Warn-only by design — package authors iterate without friction.

## When invoked: blackbox a package

1. Resolve the monorepo root (nearest ancestor with `.claude/`, or repo root)
   and the target package directory the user named.
2. If `<root>/.claude/scripts/blackbox/` does not exist (first use in this
   repo), run the installer:

   ```bash
   node ~/.claude/skills/blackbox-add/scripts/init.mjs <root>
   ```

   `init.mjs` is idempotent. It vendors the four runtime scripts into
   `<root>/.claude/scripts/blackbox/`, merges the three hook bindings
   into `<root>/.claude/settings.json` (preserving any existing hooks),
   creates an empty `<root>/.claude/blackbox.json` if absent, and
   appends `.claude/.blackbox-postedit-*` to `<root>/.gitignore`.
3. Add the package path (relative to root, unique, sorted) to
   `<root>/.claude/blackbox.json` under `"packages"`.
4. Run `node <root>/.claude/scripts/blackbox/sync.mjs` to materialise
   `<pkg>/BLACKBOX.md` and write `<pkg>/.claudeignore`. Report the
   checksum and any thin-contract warnings.
5. `BLACKBOX.md` and `<pkg>/.claudeignore` are generated — do not
   hand-edit. Commit them, along with the vendored scripts under
   `<root>/.claude/scripts/blackbox/`, so teammates get the contract
   and the enforcement.
6. Tell the user: the package is now blackboxed; to develop it run
   `BLACKBOX_OPEN=<path> claude` or launch `claude` from inside the package.

## Un-blackbox a package

Remove its entry from `<root>/.claude/blackbox.json`, delete
`<pkg>/BLACKBOX.md` and `<pkg>/.claudeignore`, and run
`node <root>/.claude/scripts/blackbox/sync.mjs` (or wait for
SessionStart). The registry is the source of truth.

## CI backstop

Add a CI step that runs, for each package in `.claude/blackbox.json`:

```bash
sum_actual=$(node ".claude/scripts/blackbox/build-manifest.mjs" "$pkg" --check)
sum_stored=$(grep -o 'checksum: [a-f0-9]*' "$pkg/BLACKBOX.md" | awk '{print $2}')
[ "$sum_actual" = "$sum_stored" ] || { echo "BLACKBOX.md drift in $pkg"; exit 1; }
```

This catches contributors who push without the PostToolUse / SessionStart
hooks running locally.

## Decisions

- [docs/adr/0001-recursive-reexport-chase.md](docs/adr/0001-recursive-reexport-chase.md)
  — typed-surface chase shape
- [docs/adr/0002-examples-dir-as-contract.md](docs/adr/0002-examples-dir-as-contract.md)
  — `examples/` exposed, tests hidden
- [docs/adr/0003-vendor-scripts-into-repo.md](docs/adr/0003-vendor-scripts-into-repo.md)
  — runtime scripts vendored into the repo, not referenced from `$HOME`

## Notes

- Scripts are plain `.mjs` (Node ESM) so they run with the `node` that
  ships with Claude Code — no TypeScript runtime or dependencies.
- The guard uses `permissionDecision: "deny"` (JSON), not `exit 2`, so
  the redirect reaches the agent cleanly.
- `tsc` fallback (JS-only packages) requires `npx tsc` to resolve in the
  package's directory. If your monorepo hoists TypeScript at the root,
  it will be found; otherwise the typed section is omitted with a
  warning and the manifest falls back to README + examples only.
