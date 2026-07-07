---
name: blackbox-edit
author: Ash Coolman
version: 1.0.0
description: Temporarily open a blackboxed package for editing, then close it again — the open/close toggle around a package created with /blackbox-add. Opening disables blackbox protection mid-session (no restart) so the agent can read/edit source; closing restores protection and rebuilds BLACKBOX.md. Every open/close is logged with a timestamp and reason. Use when the user says "open blackbox", "edit blackboxed package", "unblackbox", "close blackbox", "restore blackbox", "reblackbox", or invokes /blackbox-edit. Companion to /blackbox-add.
argument-hint: "<package-path> <reason>" to open, or "--restore <package-path>" to close
---

# blackbox-edit

The open/close toggle for a package that was made a black box with `/blackbox-add`.
Opening temporarily removes blackbox protection so the agent can read and edit
the package source mid-session — no restart required. Closing restores
protection and rebuilds `BLACKBOX.md` from the current source.

Works because `guard.mjs` reads `.claude/blackbox.json` fresh on every
PreToolUse invocation — removing a package from the registry immediately
lifts the guard. Deleting `<pkg>/.claudeignore` lifts the secondary block.

## Routing

- `/blackbox-edit <pkg> <reason>` → Section A (open — disable protection for editing)
- `/blackbox-edit --restore <pkg>` → Section B (close — restore protection)

---

## Section A — Open (disable protection for editing)

### A1. Parse arguments

First argument: package path relative to repo root (e.g. `packages/icon-creator`).
Remaining text: reason string (required — why this package needs opening).

If no reason provided, ask the user for one. Do not proceed without a reason.

### A2. Resolve and validate

1. Find the monorepo root: nearest ancestor of cwd containing `.claude/blackbox.json`.
2. Read `.claude/blackbox.json`. Parse `packages[]`.
3. If the package is NOT in the array:
   - Scan `.claude/blackbox-audit.log` for an `OPEN` entry for this package without a matching `CLOSE`. If found, report: "Already open since <timestamp> for: <reason>. Run `/blackbox-edit --restore <pkg>` when done."
   - If not found, report: "Package is not blackboxed. Nothing to do."
   - Stop either way.
4. Verify the package directory exists on disk.

### A3. Disable protection

5. Read `.claude/blackbox.json`, remove the package from `packages[]`, write back (2-space indent, trailing newline, sorted array).
6. Rename `<pkg>/.claudeignore` to `<pkg>/.disabled_claudeignore` via Bash: `mv "<pkg>/.claudeignore" "<pkg>/.disabled_claudeignore" 2>/dev/null || true`.
7. Do NOT delete `<pkg>/BLACKBOX.md` — keep as reference.

### A4. Audit log

8. Append to `.claude/blackbox-audit.log` (create if missing):
   ```
   [2026-06-01T12:34:56.789Z] OPEN <package-path> reason="<reason>"
   ```
   Use `date -u +%Y-%m-%dT%H:%M:%S.000Z` for the timestamp.

### A5. Confirm

9. Report to user:
   > Blackbox opened for `<path>`. Source is now readable/editable.
   > Run `/blackbox-edit --restore <path>` when done.

### A6. Stale check

10. Scan `.claude/blackbox-audit.log` for any other `OPEN` entries without matching `CLOSE`. If any exist, warn:
    > Note: `<other-path>` has been open since <timestamp>. Consider `/blackbox-edit --restore` if done.

---

## Section B — Close (restore protection)

### B1. Parse

First argument: package path. No reason needed.

### B2. Validate

1. Read `.claude/blackbox.json`. If the package is already listed, report "Already blackboxed. Nothing to do." and stop.
2. Verify package directory exists.

### B3. Restore protection

3. Read `.claude/blackbox.json`, add the package to `packages[]` (sorted, unique), write back.
4. Restore `.claudeignore`: `mv "<pkg>/.disabled_claudeignore" "<pkg>/.claudeignore" 2>/dev/null || true`.
5. Run sync to regenerate `.claudeignore` and rebuild `BLACKBOX.md`:
   ```bash
   CLAUDE_PROJECT_DIR="<repo-root>" node "$HOME/.claude/skills/blackbox-add/scripts/sync.mjs"
   ```

### B4. Audit log

6. Append to `.claude/blackbox-audit.log`:
   ```
   [2026-06-01T13:00:00.000Z] CLOSE <package-path>
   ```

### B5. Confirm

7. Report to user:
   > Blackbox closed for `<path>`. BLACKBOX.md rebuilt from current source.

---

## Edge cases

- **`.claudeignore` already missing**: `mv` with `|| true` handles this silently. The rename preserves the file for closing so `sync.mjs` doesn't need to recreate from scratch.
- **Multiple packages**: Process each in sequence. Each gets its own audit log entry.
- **Concurrent sessions**: Modifying `blackbox.json` affects all sessions against this repo. Note this to the user.
- **New session without closing**: The package stays open because it was removed from the registry. `sync.mjs` (SessionStart) only processes packages listed in `blackbox.json`. The audit log is the only record — the stale check (A6) catches this.

## Audit log format

File: `.claude/blackbox-audit.log` (gitignored by `*.log` pattern).
One line per event:
```
[ISO-8601] ACTION package-path key="value"
```
Actions: `OPEN`, `CLOSE`.
