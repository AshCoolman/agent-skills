---
name: migrate-to-pnpm
description: Migrate a Node.js project from yarn or npm to pnpm v11 with the repository’s locked supply-chain hardening policy. Use for “migrate to pnpm”, “switch from yarn/npm”, or `/migrate-to-pnpm`.
metadata:
  version: 2.0.0
---

# Migrate to pnpm

Run the installed gate before any edit:

```bash
SKILL_REGISTRY="${CODEX_HOME:-$HOME/.codex}/agent-skills-paths"
SKILL_DIR="$(awk -F= '$1 == "migrate-to-pnpm" { print substr($0, index($0, "=") + 1) }' "$SKILL_REGISTRY" 2>/dev/null)"
SKILL_DIR="${SKILL_DIR:-${CODEX_SKILLS_DIR:-$HOME/.codex/skills}/migrate-to-pnpm}"
bash "$SKILL_DIR/pnpm-migrate-gate" [target-dir]
```

The migration preserves these locked `pnpm-workspace.yaml` safeguards:

```yaml
minimumReleaseAge: 4320
trustPolicy: no-downgrade
verifyDepsBeforeRun: error
blockExoticSubdeps: true
```

Never weaken those settings to unblock installation. Keep existing stricter
values, use reviewed per-package exceptions only where the policy supports
them, and stop when no safe workaround exists.

Inventory the project first, including existing lockfiles, workspace layout,
scripts, and a baseline for build/lint/test. Read `.npmrc` only through the
safe audit helper:

```bash
bash "$SKILL_DIR/audit-npmrc-keys" <repo>
```

Set `packageManager` to the current pnpm v11 version, migrate workspace globs
and resolutions into `pnpm-workspace.yaml`, replace package-manager commands,
then import/install before deleting old lockfiles. Use `pnpm exec` for local
binaries and `workspace:*` for workspace dependencies.

After a successful install, verify build, lint, test, dev startup, hardening,
and stale package-manager references. Compare to the baseline; fix a
pass-to-fail regression or report it. Stage only files changed by this
migration, and never commit without a separate user request.
