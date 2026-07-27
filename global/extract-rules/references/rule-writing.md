# Writing rules (from code.claude.com/docs/en/memory#set-up-rules)

Load this when you need the exact conventions for `.claude/rules/` files.

## What qualifies as a rule — extract only these

- A **gotcha** that cost real time: a wrong assumption, a silent failure, a
  footgun (e.g. "symlinked dirs fail `isDirectory()` — stat-follow them").
- A **non-obvious command / path / flag** found by trial and error (e.g. "pin
  the ref with `--source-ref` or verification passes on any branch").
- A **decision + its reason**, so it isn't relitigated ("publish to a rolling
  `latest` prerelease because a prerelease is never GitHub's auto-'Latest'").
- A **shortcut** to buried info (where a thing lives, which script does what).

Not a rule: anything the repo already records (README, code structure, git
history), and anything true only for the one task you just did.

## How to write them (per the docs)

- **One topic per file**, descriptive name: `.claude/rules/testing.md`,
  `.claude/rules/ci-release.md`. All `.md` under `.claude/rules/` auto-load,
  recursively — no import or index needed for them to take effect.
- **Specific and imperative**, one actionable line each: "Run `pnpm test`
  before committing", not "test your code". "API handlers live in
  `src/api/handlers/`", not "keep files organised".
- Add **`paths:` frontmatter** when a rule applies only to certain files, so it
  loads only when those files are touched (the docs' mechanism for conditional
  loading — prefer this over stuffing everything into always-on rules).
- **Don't contradict** an existing rule — if two conflict, one is picked
  arbitrarily. Reconcile into one.
- Group related learnings into **one file**, not one file per line.

## The session root

Rules and the TOC live at the **session root**: the repo root, or — in a
monorepo — the effective subroot for the group of related packages you're in
(the nearest ancestor dir that owns a `.claude/`). Rules go under
`<root>/.claude/rules/`; the TOC goes in `<root>/.claude/CLAUDE.md`.
