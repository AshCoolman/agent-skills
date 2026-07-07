# Skill Design

## Skill design rule

A skill is a folder, not a markdown blob.

Use the filesystem as progressive disclosure.

## Description field

The description is for Claude’s trigger decision.

Bad:

```yaml
description: Helps with frontend.
```

Good:

```yaml
description: Use when modifying React Router v6 route wiring, route-level loaders, nested layouts, or URL/state synchronization in this repo.
```

Write descriptions as “use when…” not as marketing copy.

## Do not state the obvious

Claude already knows generic coding.

Bad skill content:

- “write clean code”
- “use meaningful names”
- “add tests”
- “handle errors”

Good skill content:

- repo-specific failure modes
- undocumented commands
- surprising constraints
- exact gotchas
- local conventions
- known broken paths
- validation commands
- examples of preferred outputs

## Gotchas are highest signal

Every skill should have a `Gotchas` section.

Good gotchas:

- “Do not import from package X; it creates duplicate React.”
- “This app uses React Router data APIs only in admin routes.”
- “Snapshots are Prettier 2 formatted; do not update with Prettier 3.”
- “Do not run the full suite; use this targeted command first.”
- “This package builds under Node 18 only.”

## Avoid railroading

Do not write brittle step-by-step procedures unless order is essential.

Prefer:

- goals
- constraints
- invariants
- validation
- examples
- escalation rules

Bad:

```text
Always edit file A, then file B, then run command C.
```

Better:

```text
Preserve route-level lazy loading. Update all route registries that reference the changed route. Validate with the route smoke test.
```

## Split heavy references

Use:

```text
SKILL.md
references/api.md
references/gotchas.md
examples/
scripts/
```

Keep `SKILL.md` short enough to load cheaply.

## Store scripts for repeated precision

If Claude repeatedly reconstructs boilerplate, add a script.

Good scripts:

- parse a config
- list affected packages
- verify generated files
- check import boundaries
- extract route table
- compare snapshots
- produce a migration report

Scripts should:

- be idempotent
- have `--help`
- fail loudly
- print PASS/FAIL
- avoid destructive defaults

## Setup

If the skill needs project-specific config, use `config.json`.

Example:

```json
{
  "testCommand": "pnpm test -- --runInBand",
  "packageManager": "pnpm",
  "sourceRoot": "src"
}
```

If config is missing, ask for the smallest missing piece.
Do not ask for setup that can be discovered safely.

## When to make a skill

Create a skill when guidance is:

- reusable
- non-obvious
- easy to trigger
- likely to prevent repeated mistakes
- better represented as files than chat

Do not create a skill for a one-off preference.
