# Shared `.npmrc` via parent-directory symlink

Optional section of `migrate-to-pnpm`. Read when the repo has, or may need, auth/private-registry config shared with sibling repos under a common parent directory. Skip otherwise — most migrations do not need this.

When several repos under one directory share auth tokens or private-registry config, duplicating the lines per repo (or committing them) is wasteful and leaks secrets. Pattern: one real `.npmrc` in a shared parent directory (often, but not necessarily, the directory holding all of an org's repos), each repo's `.npmrc` a symlink to it. Pnpm reads the symlink as the project `.npmrc` and follows it; auth/registry config loads once, applies everywhere. Do not assume the parent `.npmrc` is meant for this repo — confirm with the org-clue check below before applying.

This affects **only** `.npmrc` (auth + registry). The hardening keys (`allowBuilds` / `nodeLinker` / `minimumReleaseAge`) still live in `pnpm-workspace.yaml` per §2 — pnpm v10+ does not read those from `.npmrc` regardless.

### Detect and ask

Before doing anything else in this section, the LLM must run the dry-run check and present the user with a single, clear yes/no prompt. Do NOT just dump script output — wrap it.

1. Run `bash ~/.claude/skills/migrate-to-pnpm/try-create-symlink-to-parent-npmrc` (dry-run) against the target repo. This tests only the **immediate parent directory** for a `.npmrc` (no ancestor walk); it reports paths only, never contents.
2. Run `bash ~/.claude/skills/migrate-to-pnpm/audit-npmrc-keys --org-clue <repo>` to gather evidence on whether the parent `.npmrc` is actually meant for this repo: it derives the repo's GitHub org (git remote) and package scope and reports, boolean-only, whether the parent `.npmrc` references them. Carry its `VERDICT` line into the prompt.
3. If the dry-run output includes `would create symlink: <repo>/.npmrc -> <parent>/.npmrc`, present this prompt (substitute the real path and the org-clue verdict). Do not assert the parent is an "org root" — state only what was found:

   > A `.npmrc` exists in the parent directory (`<parent>/.npmrc`). pnpm won't read it via ancestor walk the way yarn did. **Org-clue:** `<paste VERDICT line — e.g. parent .npmrc references this repo's org/scopes — likely relevant>`. Symlink this repo's `.npmrc` to it so pnpm picks up that auth/registry config?
   >
   > Full explanation: file:///Users/ashleycoleman/.claude/skills/migrate-to-pnpm/docs/npmrc-symlink.html
   >
   > ❯ 1. Yes, create symlink
   >      Symlink `.npmrc` → parent `.npmrc`, add both `.npmrc` and `npm-link` to `.gitignore`
   > 2. No, skip
   >      Leave as-is. Pnpm won't see the parent `.npmrc` — set auth manually if needed.

4. On `1`: run with `--apply`. On `2`: skip section, continue migration.

If output includes `WARN: ... real file shadowing`, `WARN: ... symlinks to ... not <parent>/.npmrc`, or `WARN: ... broken receipt` — surface the warning verbatim and stop. Do not auto-fix.

### Setup

1. Place auth/registry lines in the shared parent directory's `.npmrc` (e.g. `~/telicent-io/.npmrc`). Real file. Per-machine; not committed.
2. From inside each repo: run `bash ~/.claude/skills/migrate-to-pnpm/try-create-symlink-to-parent-npmrc` (dry-run report) then add `--apply` to execute. The script:
   - Creates `repo/.npmrc` symlink → `<parent>/.npmrc`.
   - Writes a `npm-link` receipt holding the resolved target path (per-machine, gitignored).
   - Appends `.npmrc` and `npm-link` to the repo's `.gitignore` (handles missing trailing newline correctly).
   - Refuses safely (exit 1, no mutation) if `repo/.npmrc` is a real file shadowing the parent, or a symlink pointing elsewhere.
   - Names/paths only — never opens or reads `.npmrc` contents.
3. Verify with `bash ~/.claude/skills/migrate-to-pnpm/try-create-symlink-to-parent-npmrc` (no flag): reports `ok: <repo>/.npmrc symlinks to <parent>/.npmrc`.

Manual fallback if the script isn't available: `ln -sf <abs-path-to-parent>/.npmrc .npmrc` then add `.npmrc` to `.gitignore`.

### Surfacing yarn-only ancestor configs

Yarn-classic walks every ancestor of cwd to `/`. Pnpm reads only project (cwd), user (`$HOME/.npmrc`), global, and builtin — no ancestor walk. So `.npmrc` files in dirs between repo and root that yarn used to read are silently ignored by pnpm.

Run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-walk-warning <repo>` to list them. Names/paths only; never reads contents. Lists:
- `.npmrc` in any ancestor between repo and `/`, excluding `$HOME` (which pnpm does read) and excluding the symlink target (which pnpm reads via the project symlink).
- `.yarnrc` / `.yarnrc.yml` in any ancestor (pnpm never reads either).
- `/etc/npmrc` if present (npm/yarn builtin, pnpm does not read).

Soft warning. Does not block migration. Lets the user prune stale experiment files or fold legitimate config into the shared parent `.npmrc`.
