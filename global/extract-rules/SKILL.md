---
name: extract-rules
author: Ash Coolman
version: 2.0.0
description: "Distil this session's hard-won, repo-specific learnings — the gotchas, non-obvious commands, dead ends, and shortcuts that were expensive to discover and are buried in the transcript — into auto-loaded .claude/rules/*.md files, then rebuild a table-of-contents cheat-sheet in the session root's CLAUDE.md. Defaults to the current session; accepts a transcript .jsonl path to mine another. Fires on '/extract-rules', 'extract the rules from this session', 'capture what we learned as rules', 'turn this session into a playbook', 'save these gotchas for future sessions'. SKIP: writing application code or CLAUDE.md prose by hand; one-off notes not meant to persist; authoring skills/hooks under templates/** or .claude/**; generic 'how does memory work' questions (read the docs)."
argument-hint: "[optional: path to a session .jsonl transcript — defaults to the current session]"
user-invocable: true
disable-model-invocation: false
---

# Skill: extract-rules

Turn expensive, session-local discoveries into cheap, always-available rules. A learning earns a rule only if a future session would otherwise re-derive it the hard way.

**Source:** no arg → mine the current conversation; a `.jsonl` path arg → mine that transcript (`~/.claude/projects/**/*.jsonl`) instead.

## Goal & invariants (not a script — order doesn't matter)

- Extract only reusable, non-obvious learnings; if none qualify, say so and stop — **never manufacture rules**.
- Each learning lands in a topic file under `<session-root>/.claude/rules/`, grouped by topic, written per `references/rule-writing.md`.
- The CLAUDE.md TOC ends up regenerated (by the hook, or by running the script directly — see below).
- Report what was added/updated and where.

For what counts as a rule, how to phrase it, `paths:` frontmatter, and how to locate the session root: read **`references/rule-writing.md`** (loaded on demand — don't inline it here).

## Regenerate the TOC

`scripts/build-rules-toc.sh [root]` upserts a `<!-- BEGIN rules-toc -->…<!-- END rules-toc -->` block into `<root>/.claude/CLAUDE.md`. Root defaults to `$CLAUDE_PROJECT_DIR` or cwd. It self-guards (no rules dir → no-op) and rewrites only when the TOC changed, so it's safe on every edit.

Wire it once in the **session root's** `.claude/settings.json` so the TOC self-heals (edits a config file — propose, don't self-install):

```json
{
  "hooks": {
    "PostToolUse": [
      { "matcher": "Write|Edit|MultiEdit",
        "hooks": [ { "type": "command",
          "command": "/absolute/path/to/build-rules-toc.sh $CLAUDE_PROJECT_DIR" } ] }
    ]
  }
}
```

## Gotchas

- **`.claude/rules/*.md` auto-load; the TOC does NOT load them.** Rules take effect by living in the directory, recursively. The TOC in CLAUDE.md is human/agent navigation only — never imply it's the loading mechanism, and don't `@import` the rule files (that just double-loads them).
- **`@import` in CLAUDE.md does not save context** — imported files load in full at launch. For conditional loading, use `paths:` frontmatter on the rule file, not an import.
- **CLAUDE.md target is <200 lines** (docs). A bloated TOC fights that — keep summaries to one line; group rules into few topic files rather than many.
- **Session root ≠ always the repo root.** In a monorepo it's the nearest ancestor owning a `.claude/`. Writing rules at the wrong root means they never load for the packages you care about.
- **The script's summary line is the rule file's first `# H1`** (else first non-empty line). A rule file with no heading still indexes, but its TOC entry is only as good as its first line — lead each rule file with a descriptive `# Title`.

## Validate

After a run: `scripts/build-rules-toc.sh <root>` a second time must print nothing (idempotent); `<root>/.claude/CLAUDE.md` must contain one `- … — \`.claude/rules/…\`` bullet per rule file, between the markers, with all pre-existing CLAUDE.md content intact.
