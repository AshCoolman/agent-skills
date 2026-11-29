---
name: migrate-to-pnpm
author: Ash Coolman
version: 2.0.0
description: "Migrate a Node.js project from yarn/npm to the latest pnpm v11, applying a locked supply-chain hardening set in pnpm-workspace.yaml. Has a go/no-go gate — bail if preconditions fail. Fires on 'migrate to pnpm', 'switch from yarn to pnpm', 'pnpm migration', '/migrate-to-pnpm'. SKIP: projects already on pnpm v11 with the full LOCKED set intact; non-Node projects; projects staying on yarn/npm."
argument-hint: "[project directory — defaults to the current repo]"
user-invocable: true
disable-model-invocation: false
---

Migrate a Node.js project from yarn/npm to pnpm v11 with supply-chain hardening.

## The LOCKED set

These five settings live as top-level camelCase keys in **`pnpm-workspace.yaml`** (pnpm v10+ reads only auth/registry from `.npmrc`; everything else must live here — https://pnpm.io/settings).

```yaml
minimumReleaseAge: 4320    # LOCKED: 3-day quarantine (pnpm's own default is 1440)
trustPolicy: no-downgrade  # LOCKED: fail if a package's trust level dropped (default: off)
verifyDepsBeforeRun: error # LOCKED: abort `pnpm run` if node_modules is out of sync (default: install)
blockExoticSubdeps: true   # LOCKED: transitive deps from registry only, no git/tarball
# Build scripts: v11 deny-by-default via strictDepBuilds. Allow reviewed packages
# in allowBuilds below, one entry + justification comment each.
```

Rationale where non-obvious: `minimumReleaseAge` catches typosquats and account takeovers in the window where they're usually found; a dropped `trustPolicy` level is an account-takeover signal; `verifyDepsBeforeRun` stops a tampered or stale tree executing scripts. `blockExoticSubdeps: true` is already the v11 default — write it anyway so a later edit to `false` is visible and gate-catchable. Do not write `strictDepBuilds: true`; it is the default, and stating it invites an edit to `false`.

**The weakening keys** — `strictDepBuilds: false`, `ignoreScripts: false`, `dangerouslyAllowAllBuilds: true`, `blockExoticSubdeps: false`, `trustPolicy: off`, `minimumReleaseAge` below 4320, `verifyDepsBeforeRun` anything but `error`.

**Never set one to unblock a step, not even "just for install, then restore."** The restore may not happen (interrupted, error, context lost), and the lockfile and `node_modules` built under weakened policy persist. If a LOCKED key blocks a step, use the documented workaround in Known pitfalls. If none exists, STOP and surface the blocker. Do not solve it by weakening security.

`# LOCKED` comments are canary markers — preserve them exactly through any later edit to this file. A missing LOCKED comment means the edit was wrong; restore it.

**Why not `ignoreScripts: true`?** The pre-v11 mechanism. On v11 it overrides the `allowBuilds` allow-list (reviewed native builds like esbuild stop working) and kills the project's own lifecycle scripts. v11 deny-by-default gives the same guarantee without the casualties. Still valid as opt-in extra-strict mode for repos with no allow-listed builds and no own lifecycle scripts.

**3 days is the standard** — not 30/60/90. Longer windows cause resolution failures without meaningfully better security. A repo already committing a stricter window keeps it (never lower an existing value); 4320 is a floor, `>=` passes.

**`nodeLinker` is conditional, not LOCKED** — a per-repo call from §1 inventory, deliberately excluded from the gate:

| Starting state | Set | Why |
|---|---|---|
| Yarn-classic / npm flat `node_modules` | `nodeLinker: hoisted` | Code assumes flat layout; isolated would break phantom-dependency `require`s en masse |
| Already pnpm strict/isolated | Leave alone (or `isolated`) | Isolated has no phantom-dep surface — force-flipping to hoisted reduces security |

## Go/no-go gate

Scripts live in `~/.claude/skills/migrate-to-pnpm/`, not on `$PATH` — invoke by full path. Run before any work; bail immediately on failure.

```bash
bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate [target-dir]
```

Automatic: (1) pnpm v11+ installed, (2) Node installed, (3) `package.json` exists, (4) not already migrated — fails only when `packageManager` is `pnpm@11*` **and** the full LOCKED set is intact; a partially-hardened repo passes and gets brought up to the full set, (5) clean git working directory, (6) hardening advisory — LOCKED keys present and correct, no weakening keys.

Manual, you verify: (7) real Node project with actual dependencies, (8) the user asked for this — never migrate proactively, (9) not mid-refactor with uncommitted intent.

On failure: name the gate, say why, remediate (gate 1 only) or stop. Never partially migrate.

**Gate 1 remediation** — pnpm missing, below v11, or a stale v11:

```bash
LATEST_V11=$(npm view pnpm@latest-11 version | tr -d "'")   # never hardcode
corepack prepare "pnpm@${LATEST_V11}" --activate
bash ~/.claude/skills/migrate-to-pnpm/pnpm-migrate-gate
```

Pin `packageManager` (§3) to this resolved version, not to an older installed v11. Corepack ships with Node ≥16.10; if missing, surface it — do not `npm install -g pnpm`, which bypasses corepack's enforcement.

## Procedure

### 1. Inventory

From `package.json`: lockfile type; `workspaces` (flat-array vs yarn-classic `{packages, nohoist}`); `resolutions`; scripts referencing `yarn` or `node node_modules/.bin/<tool>`; existing `.npmrc` / `.yarnrc` / `.yarnrc.yml`.

**Do not read `.npmrc` directly** — a secret-defence layer may forbid it (Read denied; any Bash/Grep mentioning the basename refused). Run `bash ~/.claude/skills/migrate-to-pnpm/audit-npmrc-keys <repo>`, the one component allowed to read it, which emits key names and counts only, never values. Leave KEEP (auth/registry) directives alone; migrate STALE keys (anything v10+ ignores there) to `pnpm-workspace.yaml`.

**Capture pre-migration baselines** for `build`, `lint`, and `test` using the *current* package manager — not pnpm, which will refuse while `packageManager` still points at yarn/npm. Record exit codes. This is the only way §9 can separate pre-existing failures from migration-caused ones.

### 2. Create or update `pnpm-workspace.yaml`

Write the LOCKED set above, with comments. If the file exists, merge in place — preserve existing globs and settings. If it already has `shamefullyHoist: false` or isolated config, leave the layout alone.

**Yarn-classic object form**: copy `packages:` globs across. `nohoist` has no pnpm equivalent — surface this, since packages it protected (typically native modules) may break at runtime *if* you set `nodeLinker: hoisted`. Isolated layout sidesteps it. Get explicit confirmation on layout before continuing.

Run `pnpm-migrate-gate --check-hardening` after this step; non-zero means a key was corrupted during the write — STOP.

### 3. Update `package.json`

- `"packageManager": "pnpm@<version>"` — the latest v11 per gate 1.
- `resolutions` and `workspaces` both migrate **add → verify → remove**: write the pnpm equivalent, read it back and confirm every entry landed, and only then delete the old field. Overrides go in `pnpm-workspace.yaml`; v11 ignores the entire `pnpm` field in `package.json`, so `pnpm.overrides` is silently dropped. Translate yarn's `/**/` syntax to pnpm's `>` (`@triply/yasqe/**/form-data` → `@triply/yasqe>form-data`). Surface the semantic change: yarn `resolutions` apply transitively only, pnpm `overrides` also hit direct deps.
- `yarn <cmd>` → `pnpm <cmd>`; bare `yarn` → `pnpm install`.
- `node node_modules/.bin/<tool>` → `pnpm exec <tool>` — pnpm bin stubs are shell scripts, not symlinks, so `node` on them is a syntax error.

Re-run `--check-hardening` if this step touched `pnpm-workspace.yaml`.

### 4. Repo-wide reference sweep

Stale references hide in shell scripts, CI configs, Dockerfiles, Makefiles, and docs.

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

Map `yarn add/remove` → `pnpm add/remove`, `npm run|test|exec` → `pnpm …`, `npm install|ci` → `pnpm install`. `npx` splits by intent: `pnpm exec` for a locally-installed tool, `pnpm dlx` for one-off remote execution.

**Do not blindly replace.** Legitimate hits: migration-history comments, `.gitignore` lockfile entries, conditional checks (`which yarn`), third-party config. Surface ambiguous ones; §10 handles `.gitignore` via `git rm`.

### 5. Other config

`lerna.json` → `npmClient: pnpm`. Surface `.yarnrc` / `.yarnrc.yml` but do not delete — §9 does that after verification passes.

### 6. Convert lockfile

`pnpm import` for `yarn.lock`, `package-lock.json`, or both (it prefers `yarn.lock`). Neither → skip; §7 generates one.

If `pnpm import` fails on quarantine, see pitfall 11 — **do not lower the global `minimumReleaseAge`.**

### 7. Install — before deleting old lockfiles

Run `pnpm install`.

- **`ERR_PNPM_IGNORED_BUILDS`** — a hard failure in v11. Add each *reviewed* package to the `allowBuilds:` map (v11 removed `onlyBuiltDependencies`): `<pkg>: true`, or a version constraint to pin the reviewed version (`esbuild: '0.21.x'`). One justification comment each. Packages you don't want built: omit them (deny is default) or `<pkg>: false` to silence the error.
- **Workspace `"*"` ranges** — change cross-workspace deps to `"workspace:*"` first.
- **`packageManager` still says yarn** — pnpm refuses to run; finish §3 first.

Iterate to exit 0. After 3 failed rounds, STOP and report — old lockfiles are intact, so the repo still rolls back. Do not proceed to §8. Re-run `--check-hardening` if any iteration edited `pnpm-workspace.yaml`.

### 8. Delete old lockfiles

Only after §7 exits 0. Remove `yarn.lock` and `package-lock.json`, then `pnpm install` once more to confirm consistency.

### 9. Verify (adversarial subagents)

**The migrating agent must not self-verify** — it is motivated to rationalize "looks fine." Delegate to independent subagents via the Agent tool, each briefed on *what to check only*, never on what was changed or why. Spawn in parallel; skip any whose script doesn't exist.

1. **Build/lint/test verifiers** (one each): "Run `pnpm <script>` in `<dir>`. Report exit code and full output verbatim. Do not fix anything."
2. **Dev server**: "Run `pnpm start` (or `dev`) in `<dir>`. Wait 10s. Report whether it still runs or crashed, quote stderr, then kill it."
3. **Hardening**: "Run `pnpm-migrate-gate --check-hardening <dir>`. Report exact output and exit code. Read `<dir>/pnpm-workspace.yaml`: confirm all four LOCKED keys present with correct values and `# LOCKED` comments; confirm no weakening key appears anywhere; confirm every `allowBuilds` and `minimumReleaseAgeExclude` entry has a justification comment."
4. **Stale references**: "Search `<dir>` for remaining `yarn`, `npx`, `npm run`, `npm install`, `node node_modules/.bin/` in source, scripts, CI configs, Dockerfiles (exclude node_modules, .git, dist, build, pnpm-lock.yaml, CHANGELOG). Report every hit with path and line."

Compare against §1 baselines: pass→pass fine; fail→fail pre-existing, document; **pass→fail is migration-caused — fix or roll back**; fail→pass investigate. With no baseline, surface as "cause unknown" and let the user judge.

Quote subagent output verbatim; do not rationalize failures. Then delete `.yarnrc` / `.yarnrc.yml`.

### 10. Stage for commit

Stage explicitly — never bare `git add`, which sweeps up unrelated working-tree changes.

```bash
git add package.json pnpm-workspace.yaml pnpm-lock.yaml
git rm yarn.lock package-lock.json .yarnrc .yarnrc.yml 2>/dev/null
```

Plus any other files actually edited. Write a commit-plan file with the message `build: migrate from yarn/npm to pnpm v11 with supply-chain hardening`. **Never run `git commit`** — the user runs `commit-plan-execute`. No exceptions, no auto-mode override.

## Known pitfalls

1. **`packageManager` says yarn** → pnpm refuses to run. Update `package.json` first.
2. **The `pnpm` field in `package.json` is ignored entirely on v11** — `pnpm.overrides`, `pnpm.allowBuilds`, all of it, silently dropped. Use `pnpm-workspace.yaml`. Applies to single-package repos too, not just workspaces.
3. **`pnpm import` 404s on workspace packages** → change `"*"` to `"workspace:*"` first.
4. **pnpm bin stubs are shell scripts** → `node node_modules/.bin/jest` is a syntax error. Use `pnpm exec jest`.
5. **`canvas` and `nan`-based native modules fail on Node 22+** → omit from `allowBuilds` (or `: false`) rather than trying to build.
6. **`nodeLinker: hoisted` is for yarn-flat migrations only** — never force it onto a repo already on isolated layout; isolated has no phantom-dep surface.
7. **`.npmrc` is not the hardening carrier on v10+** — only auth/registry is read from it. The agent often cannot read it (secret-defence); use `audit-npmrc-keys` to find stranded keys by name.
8. **yarn-classic `nohoist` has no equivalent** — silently lost. Native modules it protected may break at runtime under `nodeLinker: hoisted`; isolated sidesteps it.
9. **`resolutions` vs `overrides` semantics differ** — yarn transitive-only, pnpm also direct. Pins meant for nested deps will override direct declarations too.
10. **`minimumReleaseAge` blocks `pnpm import`/`install` on recently-published packages** that `yarn.lock` already pinned (yarn had no quarantine). **Do not lower the global floor.** In order of preference:
    - **(a) Fresh resolution** — skip `pnpm import`, delete `yarn.lock`, let `pnpm install` resolve afresh. Picks the latest version passing quarantine, which may differ from the yarn pin. Try this first.
    - **(b) Reviewed per-package exclusion** — `minimumReleaseAgeExclude` (`string[]` of names/patterns) keeps the global floor intact for everything else. Each entry is a security exception needing `allowBuilds`-level scrutiny; surface the list for confirmation first.

      ```yaml
      minimumReleaseAge: 4320           # LOCKED floor unchanged
      minimumReleaseAgeExclude:
        - '@scope/needed-pkg'           # reviewed 2026-06-18: blocks import; verified publisher + provenance
      ```
    - **(c) Wait** out the 3 days. There is no safe shortcut that lowers the floor.
11. **`verifyDepsBeforeRun: error` aborts `pnpm run` on a stale tree** → the fix is `pnpm install` to sync, never lowering the key. The abort is the intended guard.
12. **`blockExoticSubdeps: true` rejects a git/tarball transitive dep** → the guard working. Direct deps may still use exotic sources; only transitive ones are blocked. There is no per-package exclusion, so the sanctioned move is to replace that dependency, not weaken the policy.

## Constraints

- Do not upgrade dependency versions, restructure layout, or add CI/linting/tooling beyond `pnpm-workspace.yaml` + `packageManager`.
- Do not delete `node_modules` unless `pnpm install` needs a clean slate.
- One project directory per migration.

## Optional: shared `.npmrc` via parent symlink

When sibling repos under one parent share auth or private-registry config. Affects `.npmrc` only — hardening keys stay in `pnpm-workspace.yaml` regardless. Read `references/npmrc-symlink.md` when the repo has, or may need, shared registry auth; skip otherwise.
