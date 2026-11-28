# Skill style guide

House rules for skills in this repo. Sources: `/thariq-agentic-engineering` (skill design), `/context-engineering` (token economy, progressive disclosure).

## The rule

**Every line must change what the model does. Delete the ones that don't.**

A skill is a trigger plus the constraints a competent model would otherwise get wrong. Nothing else. It is loaded whether or not it's needed, so an unearned line is not neutral — it dilutes the lines that matter and buys nothing.

The test, applied per line:

> Remove this line. Does the model now do something different, or worse?

No → it never earned its place. Not "trim it", not "move it to a reference" — delete it. A line that fails the test fails just as hard in `references/`.

Corollaries:

- A line that is true of any competent engineer on any task teaches nothing. "Write clean code", "handle errors", "consider edge cases", "be thorough."
- Restating the skill's own name or description in prose is a free line for the reader and a wasted one for the model.
- A heading over a section short enough to read without one is structure exceeding content.
- Two lines saying the same thing at different specificity: keep the specific one.

There is no word budget, because a budget is the wrong instrument — it can be satisfied by padding to just under it, or by moving unearned prose into a reference file and calling it compliant. A 600-word skill where every line is load-bearing is correct. A 90-word skill with two dead lines is not.

Length still carries information: if a `SKILL.md` runs long, the earn test has usually been skipped rather than passed. Read it back line by line before assuming otherwise. For calibration, `migrate-to-pnpm` (4,972 words) and `review-from-linus-torvalds` (5,507) have no reference files; neither survives the test as written.

## What earns its place

- Repo-specific failure modes
- Exact gotchas — checkable and surprising
- Validation commands
- Output format, when the format is the point
- Escalation rules ("if X remains disputed, name it and stop")
- The trigger conditions, in `description`

## Frontmatter

```yaml
---
name: skill-name
author: Ash Coolman
version: 1.0.0
description: "Use when <situation>. Fires on '/skill-name', '<natural phrasing>'. SKIP: <adjacent skill and when to prefer it>."
argument-hint: "<what the argument is — defaults to X>"
user-invocable: true
disable-model-invocation: false
---
```

`description` is a routing key, not a summary — it is read to decide whether to fire. Write "use when…", never marketing copy.

`SKIP:` earns its place wherever a neighbour exists (`challenge` vs `assess-plan` vs `review-from-linus-torvalds`); naming the neighbour stops the wrong skill firing. Omit it when nothing is close.

`version` is load-bearing: `install-skills.sh` compares it against the installed copy to decide INSTALL / UPDATE / REPLACE. Skip the bump and your edit silently never reaches `~/.claude/skills`.

## Progressive disclosure

The filesystem is the mechanism. A skill is a folder.

```
SKILL.md            always loaded — trigger + constraints
references/*.md     loaded on demand, when SKILL.md points at it
scripts/            for anything reconstructed from scratch repeatedly
```

A reference holds detail that earns its place but not on every invocation — a full flag matrix, a long API table. Point at it by path and say when to read it. Never summarise it inline: a summary plus the file is the same content twice, and the two drift.

`thariq-agentic-engineering` is the shape to copy — a short body, 5 references, each loaded only for the task that needs it.

## Prescribe output, not procedure

Where the value is a specific reply shape, give the template verbatim and say "reply only:". Where the value is judgment, give goals and invariants and let the model route.

Step-by-step procedures earn their place only when order is load-bearing. `challenge` earns its numbered steps because the round-trip sequence *is* the skill.

Bad:

```text
Always edit file A, then file B, then run command C.
```

Better:

```text
Preserve route-level lazy loading. Update every registry referencing the
changed route. Validate with the route smoke test.
```

## Gotchas

Include gotchas when the skill has real ones. Never manufacture them to fill a template — an invented gotcha is worse than silence, because it teaches something untrue.

Real ones are checkable and surprising:

- "Do not import from X; it creates duplicate React."
- "Snapshots are Prettier 2 formatted; do not update with Prettier 3."
- "This package builds under Node 18 only."

## Anti-patterns

| Pattern | Why it costs | Fix |
|---|---|---|
| Line true of any engineer on any task | Zero signal, dilutes real constraints | Delete |
| Prose restating `name` or `description` | Reader-facing, model-useless | Delete |
| Heading over a section readable without one | Structure exceeding content | Drop the heading |
| Unearned prose moved to `references/` | Still dead, now harder to see | Delete, don't relocate |
| Summarising a reference inline | Same content twice, drifts apart | Point at the path only |
| Vague description | Wrong skill fires, or none does | "Use when…" + triggers + `SKIP:` |
| Content edit without `version` bump | Installer sees no change, edit never lands | Bump `version` |
| Procedure where order doesn't matter | Brittle on the unanticipated case | State goals and invariants |

## Before committing

- [ ] Read the body line by line; each one changes behaviour or is gone
- [ ] `description` says when to fire, and names the neighbour to skip if one exists
- [ ] `version` bumped
- [ ] References hold detail that earns its place, just not every invocation
- [ ] `./install-skills.sh --dry-run` shows the expected UPDATE
