---
name: migrate-to-pnpm
author: Ash Coolman
version: 1.1.0
description: "Migrate a Node.js project from yarn/npm to the latest pnpm v11 with supply-chain hardening. Enforces, all LOCKED in pnpm-workspace.yaml: minimumReleaseAge>=4320 (floor; 3 days in minutes; existing stricter values stay), v11 deny-by-default build scripts (strictDepBuilds + allowBuilds allow-list), trustPolicy:no-downgrade, verifyDepsBeforeRun:error, and blockExoticSubdeps:true. Installs the latest pnpm v11 via corepack; packageManager field pinned; nodeLinker per-repo (hoisted for yarn-flat migration, isolated for pnpm-strict). Has a go/no-go gate checklist — bail immediately if preconditions fail. Fires on utterances like 'migrate to pnpm', 'switch from yarn to pnpm', 'pnpm migration', '/migrate-to-pnpm'. SKIP: projects already on pnpm v11 with the full LOCKED hardening set intact in pnpm-workspace.yaml; non-Node projects; projects where the user wants to stay on yarn/npm."
---

# Skill: migrate-to-pnpm

Migrate a Node.js project from yarn/npm to pnpm v11 with supply-chain hardening.

## Non-negotiable requirements

These are hard constraints. Do not weaken, skip, or substitute any of them.

| Requirement | Value | Why |
|---|---|---|
| pnpm version | **latest v11.x** (11.0.0+) | v11 makes `ERR_PNPM_IGNORED_BUILDS` a hard failure, enforcing explicit script allowlists. Install the newest v11 (resolve at migration time — see gate-1 remediation), not a pinned old one |
| Build-script policy | **v11 deny-by-default intact** | `strictDepBuilds` defaults to `true`: a dependency's install scripts run ONLY if allow-listed in the `allowBuilds` map. Never set `strictDepBuilds: false`, `ignoreScripts: false`, or `dangerouslyAllowAllBuilds: true` |
| `minimumReleaseAge` | **4320** (3 days × 1440 min) | Quarantine window — most typosquat and account-takeover packages are caught in the first days after publishing. pnpm's own v11 default is only `1440` (1 day); this skill raises it to 3 |
| `trustPolicy` | **`no-downgrade`** | Installation fails if a package's trust level (provenance/signature evidence) has dropped versus prior releases — an account-takeover / republish signal. pnpm default is `off` |
| `verifyDepsBeforeRun` | **`error`** | `pnpm run` aborts if `node_modules` is out of sync with the lockfile, so a tampered or stale install can't silently execute scripts. pnpm default is `install` (auto-fix, no abort) |
| `blockExoticSubdeps` | **`true`** | Transitive deps may not resolve from git repos or tarball URLs — only registry sources. Shrinks the supply-chain surface. This IS the v11 default; the skill asserts it so a later edit to `false` is caught |
| `packageManager` field | **`pnpm@<exact-version>`** | Enables corepack enforcement; prevents accidental yarn/npm use. Pin the latest v11 resolved at migration time |

**Layout key (`nodeLinker`) — conditional, not non-negotiable.** Picks one of two values based on where the repo is starting from:

| Starting state | Set | Why |
|---|---|---|
| Yarn-classic / npm flat `node_modules` | `nodeLinker: hoisted` | Code assumes flat layout — switching to pnpm's strict isolated layout would break phantom-dependency `require`s en masse |
| Already on pnpm strict/isolated (e.g. `shamefullyHoist: false`) | Leave alone (or set `nodeLinker: isolated`) | Isolated layout is strictly safer — no phantom-dep surface. Force-flipping to hoisted would REDUCE security |

The gate enforces `minimumReleaseAge` and the absence of build-script weakenings (`strictDepBuilds: false`, `ignoreScripts: false`). `nodeLinker` is a per-repo decision the LLM makes from §1 inventory.

**Why not `ignoreScripts: true`?** It was this skill's pre-v11 mechanism. On v11 it is a blanket disable: it overrides the `allowBuilds` allow-list (reviewed native builds like esbuild stop working) and also kills the project's OWN lifecycle scripts (e.g. a preinstall guard that blocks npm/yarn). v11's built-in deny-by-default gives the same guarantee — no unreviewed dependency script runs — without those casualties. Setting `ignoreScripts: true` remains valid as an optional extra-strict mode for repos with zero allow-listed builds and no own lifecycle scripts.

**File location.** All hardening + layout settings live in **`pnpm-workspace.yaml`** at the project root — YAML, camelCase, top-level keys. pnpm v10+ reads only auth and registry settings from `.npmrc`; all other settings must live in `pnpm-workspace.yaml` or `~/.config/pnpm/config.yaml`. Source: https://pnpm.io/settings.

Do NOT use a longer quarantine (`30d` / `60d` / `90d` equivalents) on new migrations. 3 days is the standard (Tom's call: considered 7, settled on 3). Longer windows cause legitimate dependency resolution failures without meaningfully better security. Exception: a repo that already commits a stricter window keeps it (fe-mono-closed: `20160` = 14 days, LOCKED) — never lower an existing value. The gate treats 4320 as a floor (`>= 4320` passes).

**NEVER temporarily disable or lower a non-negotiable key to unblock a step.** Setting `minimumReleaseAge: 0` (or any value below 4320), `strictDepBuilds: false`, `ignoreScripts: false`, `dangerouslyAllowAllBuilds: true`, `trustPolicy: off`, `verifyDepsBeforeRun` to anything other than `error`, `blockExoticSubdeps: false`, blanket-allowing packages in `allowBuilds` without review, or removing any of these keys — even "just for import/install, then restore" — defeats the security guarantee. The restore step may not happen (interrupted, error, context lost), and the lockfile/node_modules created under weakened policy persist. If a non-negotiable key causes a step to fail, use the documented workaround for that failure (see Known Pitfalls). If no workaround exists, STOP and surface the blocker to the user. Do not solve it by weakening security.

## Go/no-go gate

Scripts live in `~/.claude/skills/migrate-to-pnpm/` — not on `$PATH` by default. Invoke with the full path: `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate [target-dir]`. Same pattern for `pnpm-walk-warning` and `try-create-symlink-to-parent-npmrc`.

Run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate` (or check manually) BEFORE doing any work. Bail immediately if any gate fails.

### Automatic gates (checked by script)

1. **pnpm is installed and v11+** — `pnpm --version` returns `11.x.x` (strips `-prerelease` suffix).
2. **Node.js is installed** — `node --version` succeeds.
3. **`package.json` exists** in the target directory.
4. **Not already migrated** — fails only when `packageManager` is `pnpm@11*` AND `pnpm-workspace.yaml` has the full LOCKED set intact (`minimumReleaseAge >= 4320`, `trustPolicy: no-downgrade`, `verifyDepsBeforeRun: error`, `blockExoticSubdeps: true`) with no build-script weakening keys. Otherwise passes (proceed) — a partially-hardened repo is NOT "already migrated" and should be brought up to the full set. `nodeLinker` is intentionally NOT in the gate (per-repo choice).
5. **Working directory is clean** (if git repo) — no uncommitted changes that would be mixed into the migration commit.
6. **`pnpm-workspace.yaml` hardening (advisory)** — if the file exists, all required LOCKED keys must be present with the correct value (`minimumReleaseAge >= 4320`, `trustPolicy: no-downgrade`, `verifyDepsBeforeRun: error`, `blockExoticSubdeps: true`) and none of the weakening keys may appear (`strictDepBuilds: false`, `ignoreScripts: false`, `dangerouslyAllowAllBuilds: true`, `blockExoticSubdeps: false`). Run after any partial prior migration.

### Manual gates (LLM must verify)

7. **Project is a Node.js project** — has actual dependencies, not just an empty `package.json`.
8. **User wants this migration** — don't migrate proactively; only when asked or dispatched.
9. **No active development conflict** — project isn't mid-refactor with uncommitted intent.

If any gate fails: state which gate failed, why, and either remediate (gate 1) or stop. Do not proceed with partial migration.

### Remediation: gate 1 failure (pnpm missing or below v11)

If gate 1 fails — pnpm missing, OR below v11, OR an older v11 than the current latest — install the latest v11 via corepack before re-running:

```bash
# Resolve the latest v11 from npm at migration time (npm's `latest-11`
# dist-tag is the newest stable v11). Do NOT hardcode a version.
LATEST_V11=$(npm view pnpm@latest-11 version | tr -d "'")
# Install + activate globally
corepack prepare "pnpm@${LATEST_V11}" --activate
# Re-run gate
bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate
```

This is also the path to take when pnpm is already v11 but stale: pin the `packageManager` field (§3) to the resolved `LATEST_V11`, not to whatever older v11 happened to be installed. Corepack ships with Node ≥16.10. If `corepack` is missing, surface to user (do not silently `npm install -g pnpm` — that bypasses corepack's packageManager enforcement). If install succeeds but gate 1 still fails, surface the version mismatch and stop.

## Procedure

### 1. Inventory

Read `package.json`. Identify:
- Current lockfile type (`yarn.lock`, `package-lock.json`, both, neither).
- `workspaces` field (single-package vs monorepo; flat-array vs yarn-classic object form `{packages, nohoist}`).
- `resolutions` field (needs migration to overrides — note semantic change: yarn `resolutions` apply only transitively, pnpm `overrides` apply to direct deps too).
- `scripts` that reference `yarn` or `node node_modules/.bin/<tool>`.
- Existing `.npmrc` / `.yarnrc` / `.yarnrc.yml`. **Do not read `.npmrc` directly** — a secret-defence layer may forbid it (Read denied; any Bash/Grep whose command text mentions the basename refused). Instead run `bash ~/.claude/skills/migrate-to-pnpm/audit-npmrc-keys <repo>`: it is the one component allowed to read the file and emits key names / counts / booleans only, never values. Act on its report — leave the KEEP (auth/registry) directives alone; for each STALE key (anything pnpm v10+ ignores in `.npmrc`, e.g. `ignore-scripts`, `shamefully-hoist`), migrate the setting to `pnpm-workspace.yaml` (§2) or drop it if redundant. `.yarnrc*` is yarn-only and is cleaned up after verification.

Capture **pre-migration baselines** for all key scripts using the CURRENT package manager (e.g. `yarn` or `npm` — NOT `pnpm`, because `packageManager` still points at yarn/npm at this stage and pnpm will refuse to run). Record pass/fail for each. This is the only way to distinguish pre-existing failures from migration-caused ones in §9.

- `build` — run `yarn build` or `npm run build` if the script exists. Record exit code.
- `lint` — run `yarn lint` or `npm run lint` if the script exists. Record exit code.
- `test` — run `yarn test` or `npm test` if the script exists. Record pass/fail per test.

### 2. Create or update `pnpm-workspace.yaml`

Add the security keys at the root of the file (YAML, camelCase, top-level). Trailing comments are fine.

```yaml
minimumReleaseAge: 4320   # LOCKED: agents must never modify (3-day quarantine)
trustPolicy: no-downgrade  # LOCKED: fail install if a package's trust level dropped
verifyDepsBeforeRun: error # LOCKED: abort `pnpm run` if node_modules is out of sync
blockExoticSubdeps: true   # LOCKED: transitive deps must come from the registry, not git/tarball
# Build scripts: v11 deny-by-default (strictDepBuilds). LOCKED: never set
# strictDepBuilds:false, ignoreScripts:false, or dangerouslyAllowAllBuilds:true.
# Allow reviewed packages in allowBuilds below, one entry + justification comment each.
nodeLinker: hoisted        # only if migrating from yarn-flat layout; omit/leave if pnpm-strict already
```

Write all four LOCKED keys (`minimumReleaseAge`, `trustPolicy`, `verifyDepsBeforeRun`, `blockExoticSubdeps`) even though `blockExoticSubdeps: true` is already the v11 default — stating it makes a later weakening edit visible and gate-catchable.

Do NOT write `ignoreScripts: true` — see "Why not `ignoreScripts: true`?" above. Do not write `strictDepBuilds: true` either; it is the default, and writing it invites a later edit to `false`. (`blockExoticSubdeps` is the deliberate exception: it is written precisely so the gate can assert it.)

The `# LOCKED: agents must never modify` comments are canary markers. They signal to both LLMs and humans that these values are non-negotiable security keys. When editing `pnpm-workspace.yaml` for any reason (adding overrides, `allowBuilds` entries, workspace globs), preserve the LOCKED lines exactly. If a LOCKED comment is missing after an edit, the edit was wrong — restore it.

If `pnpm-workspace.yaml` does not exist, create it with the security keys including LOCKED comments (+ `nodeLinker: hoisted` if migrating from yarn-flat). Workspace `packages:` globs added below if needed.

If it exists already (monorepo with `packages:`), merge in place — preserve existing globs and any other settings, add the security keys as top-level entries. If the existing file has `shamefullyHoist: false` or already-isolated config, leave the layout alone — do NOT add `nodeLinker: hoisted`.

**Yarn-classic workspaces object form.** If `package.json` has `workspaces: {packages: [...], nohoist: [...]}`, copy the `packages:` globs to `pnpm-workspace.yaml`. `nohoist` has no pnpm equivalent. Surface this to the user: any package previously protected by `nohoist` (typically native modules that must not be hoisted) may break at runtime IF you set `nodeLinker: hoisted`. Isolated layout sidesteps this — native modules stay per-package. Get explicit user confirmation on layout choice before continuing.

**Do not write the hardening keys into `.npmrc`.** Pnpm v10+ ignores them there. If a `.npmrc` exists for auth/registry, leave it alone.

**Post-step hardening check.** Run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate --check-hardening` after this step. If it exits non-zero, STOP — a security key was corrupted during the write.

### 3. Update `package.json`

- Set `"packageManager": "pnpm@<version>"` (from `pnpm --version` — which gate 1 ensures is the latest v11; if pnpm was already an older v11, re-run gate-1 remediation to install `latest-11` first so this pins the newest).
- If `resolutions` exists — **add-then-verify-then-remove** (never remove the old field before the pnpm equivalent is confirmed in place):
  1. **Add**: Write `overrides:` in `pnpm-workspace.yaml` (top-level YAML key). Translate yarn's `/**/` nested-override syntax to pnpm's `>` syntax (e.g. `@triply/yasqe/**/form-data` → `@triply/yasqe>form-data`). pnpm v11 ignores the entire `pnpm` field in `package.json`, so `pnpm.overrides` there is silently dropped — write to `pnpm-workspace.yaml` only.
  2. **Verify**: Read back `pnpm-workspace.yaml` and confirm every entry from `resolutions` has a corresponding entry in `overrides:` with correct package name and version. Surface the semantic change: yarn `resolutions` apply only transitively; pnpm `overrides` apply to direct deps too. User may need to drop or rewrite entries.
  3. **Remove**: Only after verification passes, remove the `resolutions` field from `package.json`.
- If `workspaces` exists (flat-array form) — same **add-then-verify-then-remove** order:
  1. **Add**: Write the globs into `pnpm-workspace.yaml` `packages:`.
  2. **Verify**: Read back `pnpm-workspace.yaml` and confirm every glob from `workspaces` appears in `packages:`.
  3. **Remove**: Only after verification passes, remove `workspaces` from `package.json`.
- Replace `yarn <cmd>` with `pnpm <cmd>` in scripts. Replace bare `yarn` (install) with `pnpm install`.
- Replace `node node_modules/.bin/<tool>` with `pnpm exec <tool>` — pnpm bin stubs are shell scripts, not symlinks; `node` on them causes a syntax error.

**Post-step hardening check.** If this step wrote to `pnpm-workspace.yaml` (overrides, workspace globs), run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate --check-hardening`. STOP if non-zero.

### 4. Codebase-wide package-manager reference sweep

Search the entire repo for stale `yarn` / `npx` / `npm` references outside `package.json`. These hide in shell scripts, CI configs, Dockerfiles, docs, and Makefiles.

```bash
grep -rn --include='*.sh' --include='*.yml' --include='*.yaml' --include='*.md' \
  --include='Dockerfile*' --include='Makefile*' --include='*.mk' --include='*.json' \
  --include='*.js' --include='*.ts' --include='*.mjs' --include='*.cjs' \
  -E '\byarn\b|\bnpx\b|\bnpm (run|install|ci|exec|test|start|build)\b' . \
  --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist \
  --exclude-dir=build --exclude-dir=coverage --exclude-dir=.next \
  --exclude='package.json' --exclude='pnpm-lock.yaml' --exclude='yarn.lock' \
  --exclude='package-lock.json' --exclude='CHANGELOG*'
```

For each hit, apply the correct replacement:

| Pattern | Replacement | Notes |
|---|---|---|
| `yarn <script>` | `pnpm <script>` | |
| `yarn` (bare, meaning install) | `pnpm install` | |
| `yarn add <pkg>` | `pnpm add <pkg>` | |
| `yarn remove <pkg>` | `pnpm remove <pkg>` | |
| `npx <tool>` | `pnpm exec <tool>` | For locally-installed tools |
| `npx <tool>` | `pnpm dlx <tool>` | For one-off remote execution (not in deps) |
| `npm run <script>` | `pnpm run <script>` | |
| `npm install` / `npm ci` | `pnpm install` | |
| `npm test` | `pnpm test` | |
| `npm exec` | `pnpm exec` | |
| `node node_modules/.bin/<tool>` | `pnpm exec <tool>` | |

**Do NOT blindly replace.** Some hits are legitimate:
- Comments describing migration history ("migrated from yarn")
- Lockfile references in `.gitignore` (`yarn.lock`, `yarn-error.log*`)
- Conditional checks (`which yarn`, `command -v npm`)
- Third-party config that isn't project-controlled

Surface ambiguous hits to the user. Fix clear-cut references. Leave `.gitignore` entries for old lockfile names — §10 handles those via `git rm`.

### 5. Update other config

- If `lerna.json` exists: change `npmClient` to `pnpm`.
- If `.yarnrc` or `.yarnrc.yml` exists: surface its presence to the user. Do not delete yet. §9 deletes it after verification passes.

### 6. Convert lockfile

- `yarn.lock` exists → `pnpm import`
- Only `package-lock.json` exists → `pnpm import`
- Both exist → `pnpm import` (uses `yarn.lock`)
- Neither exists → skip; `pnpm install` in §7 will generate one.

If `pnpm import` fails due to `minimumReleaseAge` quarantine (recently-published packages pinned in the old lockfile): skip the import, delete the old lockfile, and let `pnpm install` in §7 do fresh resolution instead — or, for a specific package that must stay pinned, add it to `minimumReleaseAgeExclude` after review. See Known Pitfall #11. **Do NOT lower the global `minimumReleaseAge`.**

### 7. Install (BEFORE deleting old lockfiles)

Run `pnpm install`. Handle failures:

- **`ERR_PNPM_IGNORED_BUILDS`**: pnpm v11 hard-fails on packages with install scripts that aren't explicitly allowed. Add each REVIEWED package to the `allowBuilds:` **map** in `pnpm-workspace.yaml` (top-level key; v11 removed `onlyBuiltDependencies` and its cousins): `<pkg>: true`, or a version constraint to pin the reviewed version (e.g. `esbuild: '0.21.x'`). One justification comment per entry. pnpm v11 ignores the entire `pnpm` field in `package.json`, so build settings there are silently dropped — this applies to ALL repos, not just workspaces.
  - Packages you do NOT want built (e.g. `canvas`, `nan`-based native modules on incompatible Node): **omit them from the map** (deny is the default), or set `<pkg>: false` to silence the unreviewed-package error for them.
- **Workspace `"*"` version ranges**: Change cross-workspace deps to `"workspace:*"` before install.
- **`packageManager` says yarn**: pnpm refuses to run. Update `package.json` first (step 3).

Iterate until `pnpm install` exits 0. If it fails after 3 rounds, STOP and report. Old lockfiles are still intact — repo is rollback-able. Do NOT proceed to step 8.

**Post-step hardening check.** If any iteration edited `pnpm-workspace.yaml` (e.g. adding `allowBuilds` entries), run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate --check-hardening`. STOP if non-zero.

### 8. Delete old lockfiles

Only after step 7's `pnpm install` has exited 0. Remove `yarn.lock` and `package-lock.json`. Run `pnpm install` once more to confirm pnpm-lock is consistent.

### 9. Verify (adversarial subagents)

The agent that performed the migration must NOT self-verify. Self-verification is biased — the same agent that made changes is motivated to rationalize "looks fine." Verification must be delegated to independent adversarial subagents that have no context of the migration steps taken.

**Spawn subagents via the Agent tool.** Each subagent gets a brief that says ONLY what to verify, NOT what was changed or why. The subagent's job is to run the command, read the full output, and report failures — not to explain them away.

**Subagent briefs** (spawn in parallel where independent):

1. **Build verifier**: "Run `pnpm build` in `<project-dir>`. Report the full exit code and any error output. Do not attempt to fix anything. If it fails, quote the exact error lines."
2. **Lint verifier**: "Run `pnpm lint` in `<project-dir>`. Report the full exit code and any error/warning output. Do not attempt to fix anything."
3. **Test verifier**: "Run `pnpm test` in `<project-dir>`. Report the exit code, number of suites, number of tests passed/failed, and quote any failure output verbatim."
4. **Dev server verifier**: "Run `pnpm start` (or `pnpm dev` if no `start` script) in `<project-dir>`. Wait 10 seconds. Report whether the process is still running or crashed. Quote any stderr output. Then kill the process."
5. **Hardening verifier**: "Run `bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate --check-hardening <project-dir>`. Report the exact output and exit code. Also read `<project-dir>/pnpm-workspace.yaml` and confirm all four required LOCKED keys are present with the correct value and a `# LOCKED` comment: `minimumReleaseAge >= 4320`, `trustPolicy: no-downgrade`, `verifyDepsBeforeRun: error`, `blockExoticSubdeps: true`. Confirm NONE of these weakening keys appear anywhere: `strictDepBuilds: false`, `ignoreScripts: false`, `dangerouslyAllowAllBuilds: true`, `blockExoticSubdeps: false`. Confirm every `allowBuilds` entry has a justification comment, and every `minimumReleaseAgeExclude` entry (if any) has a reviewed-date justification comment."
6. **Stale reference verifier**: "Search `<project-dir>` for any remaining `yarn`, `npx`, `npm run`, `npm install`, or `node node_modules/.bin/` references in source files, scripts, CI configs, and Dockerfiles (exclude node_modules, .git, dist, build, pnpm-lock.yaml, CHANGELOG). Report every hit with file path and line number."

Skip any verifier whose script doesn't exist in `package.json` (e.g. no `build` script → skip build verifier).

**Compare results against the §1 pre-migration baselines:**
- Passing before AND after → fine.
- Failing before AND after → pre-existing, document and continue.
- Passing before, failing after → migration-caused. Fix or rollback.
- Failing before, passing after → unexpected; investigate.

If no §1 baseline exists for a given script, surface every failure to the user as "cause unknown — pre-existing or migration-caused" and let them judge.

**Also in §1 — capture baselines for build and lint, not just test.** Run `yarn build` / `npm run build` and `yarn lint` / `npm run lint` before any changes, record pass/fail. Without baselines, you cannot distinguish pre-existing from migration-caused failures.

**After all subagents report:** the main agent reads their outputs, compiles a pass/fail table, and surfaces any failures. Do not rationalize failures — quote the subagent output verbatim. If any migration-caused failure is found, fix or rollback before proceeding to §10.

- Delete `.yarnrc` / `.yarnrc.yml` if present.

### 10. Stage for commit

Stage ONLY the files this migration touched — do NOT use bare `git add` (would sweep up any unrelated working-tree changes). Stage explicitly:

```
git add package.json pnpm-workspace.yaml pnpm-lock.yaml
git rm yarn.lock package-lock.json .yarnrc .yarnrc.yml 2>/dev/null
```

…then any other files actually edited (scripts, lerna.json, etc.). Do NOT run `git commit` directly (per global rule).

Write a commit-plan file with the suggested message:

```
build: migrate from yarn/npm to pnpm v11 with supply-chain hardening
```

User runs `commit-plan-execute` to commit. No exceptions, no auto-mode override.

## Known pitfalls

These were discovered during prior migrations. Handle proactively:

1. **pnpm refuses to run if `packageManager` says yarn** — update `package.json` before any pnpm command.
2. **`pnpm` field in `package.json` is ignored entirely on v11** — `pnpm.overrides`, `pnpm.allowBuilds`, and all other `pnpm.*` keys are silently dropped. Use `pnpm-workspace.yaml` top-level keys instead. This applies to ALL repos (single-package and workspace), not just workspaces.
3. **`pnpm import` 404s on workspace packages** — change `"*"` version ranges to `"workspace:*"` first.
4. **pnpm bin stubs are shell scripts** — `node node_modules/.bin/jest` → syntax error. Use `pnpm exec jest`.
5. **`canvas`, `nan`-based native modules fail on Node 22+** — omit from the `allowBuilds` map (or set `: false`) rather than trying to build.
6. **`ERR_PNPM_IGNORED_BUILDS` is a hard failure in v11** — must explicitly allow every package with install scripts.
7. **`nodeLinker: hoisted` only for yarn-flat migration** — set it when the source code assumes flat `node_modules` (require-by-phantom-dep). Do NOT force it onto repos already running pnpm's isolated/strict layout — isolated has a smaller attack surface (no phantom-dep access).
8. **`.npmrc` is not the hardening carrier on pnpm v10+** — only auth/registry settings are read from `.npmrc`. `allowBuilds`, `nodeLinker`, `minimumReleaseAge` (and every other non-auth/registry key) live in `pnpm-workspace.yaml`. Source: https://pnpm.io/settings. The agent often cannot read `.npmrc` to find such stranded keys (secret-defence layer) — use `audit-npmrc-keys <repo>` (§1), which reports them by name only.
9. **yarn-classic `nohoist` has no pnpm equivalent** — silently lost during workspace conversion. Native modules previously protected by `nohoist` may break at runtime IF you set `nodeLinker: hoisted` uniformly. Isolated layout (pnpm default) keeps per-package boundaries and sidesteps the issue.
10. **yarn `resolutions` vs pnpm `overrides` semantic mismatch** — yarn applies transitively only; pnpm applies to direct deps too. Pins intended only for nested deps will also override direct declarations.
11. **`minimumReleaseAge` blocks `pnpm import` or `pnpm install` on recently-published packages** — the quarantine rejects packages published within 3 days. During migration this can fire on versions that `yarn.lock` already pinned (yarn had no quarantine). **Do NOT lower or disable the global `minimumReleaseAge`.** Resolve it with one of these, in order of preference:
    - **(a) Fresh resolution.** Skip `pnpm import` entirely — delete `yarn.lock`, run `pnpm install` to resolve afresh (§7). Fresh resolution picks the latest version that passes quarantine, which may differ from the yarn-pinned version. Try this first.
    - **(b) Per-package exclusion (reviewed).** If a *specific* package genuinely must stay at the quarantined version, add it to `minimumReleaseAgeExclude:` in `pnpm-workspace.yaml` — pnpm's documented escape hatch (`string[]` of package names/patterns). This keeps the global 4320 floor intact for every other package. Each entry is a security exception, so it requires the same scrutiny as an `allowBuilds` entry: review the package, then add it with a justification comment carrying the review date. Surface the list to the user for confirmation before adding.

      ```yaml
      minimumReleaseAge: 4320           # LOCKED floor unchanged
      minimumReleaseAgeExclude:
        - '@scope/needed-pkg'           # reviewed 2026-06-18: blocks pnpm import; verified publisher + provenance
      ```

    - **(c) Wait.** If neither fits, wait for the 3-day window to pass. There is no safe shortcut that lowers the floor.
12. **`verifyDepsBeforeRun: error` aborts `pnpm run` when `node_modules` is stale** — if a script (or a verification subagent in §9) fails with a deps-out-of-sync error, the fix is `pnpm install` to sync, NOT lowering the key to `install`/`warn`/`false`. The abort is the intended guard against running scripts against a tampered or half-installed tree.
13. **`blockExoticSubdeps: true` rejects a transitive dep pinned to a git/tarball URL** — a sub-dependency resolving from a git repo or tarball (not the registry) fails install. This is the guard working. Do NOT set `blockExoticSubdeps: false`. If a *direct* dependency legitimately needs a git/tarball source, that is still allowed (only transitive ones are blocked); if a transitive one truly must use an exotic source, surface it to the user — there is no per-package exclusion for this key, so the only sanctioned move is to remove or replace that dependency, not weaken the policy.

## Post-migration verification checklist

Before reporting success, confirm ALL of these:

- [ ] `pnpm-workspace.yaml` has all four required LOCKED keys with correct values and LOCKED comments intact: `minimumReleaseAge >= 4320` (4320 on new migrations; existing stricter values stay), `trustPolicy: no-downgrade`, `verifyDepsBeforeRun: error`, `blockExoticSubdeps: true`. No weakening keys present (`strictDepBuilds: false` / `ignoreScripts: false` / `dangerouslyAllowAllBuilds: true` / `blockExoticSubdeps: false`). `allowBuilds` and `minimumReleaseAgeExclude` entries each reviewed + justified. `nodeLinker` set per repo: `hoisted` for yarn-flat migrations, omitted / `isolated` for pnpm-strict repos.
- [ ] `package.json` has `"packageManager": "pnpm@11.x.x"` pinned to the latest v11 resolved at migration time.
- [ ] No `yarn.lock` or `package-lock.json` remain.
- [ ] No `.yarnrc` / `.yarnrc.yml` remain.
- [ ] `pnpm install` exits 0.
- [ ] `pnpm build` passes (or pre-existing failures documented against the §1 baseline).
- [ ] `pnpm lint` passes (or pre-existing failures documented against the §1 baseline).
- [ ] `pnpm test` passes (or pre-existing failures documented against the §1 baseline).
- [ ] Dev server (`pnpm start` / `pnpm dev`) starts without crashing.
- [ ] No `yarn` references remain in `package.json` scripts.
- [ ] No `yarn` / `npx` / `npm run` / `npm install` references remain in shell scripts, CI configs, Dockerfiles, or docs (§4 sweep).
- [ ] No `node node_modules/.bin/<tool>` patterns remain in scripts.
- [ ] Changes staged via `git add`; commit-plan file written (user runs `commit-plan-execute`).

## Optional: shared `.npmrc` for auth/registry via a parent-directory symlink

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

## Constraints

- Do not upgrade dependency versions.
- Do not restructure project layout.
- Do not add CI config, linting, or tooling beyond `pnpm-workspace.yaml` + `packageManager`.
- Do not delete `node_modules` unless `pnpm install` requires a clean slate.
- If `pnpm install` fails after 3 rounds of fixing `allowBuilds`, report and stop with original lockfiles intact (step 7 ordering preserves rollback).
- Each migration is scoped to one project directory.
- **Never run `git commit`.** Only stage files (`git add`) and write commit-plan files. User commits via `commit-plan-execute`. No exceptions, no auto-mode override.
