# Principles

## Claude Code is closer to a small game engine than a TUI

Think in terms of:

- world state
- tools
- permissions
- loops
- saved artifacts
- player/user intervention
- branching timelines
- rollback
- parallel workers
- observability

A bad Claude workflow is a long chat.
A good Claude workflow is a harness.

## Agent loop

Use this loop:

1. Build context
2. Decide
3. Act
4. Validate
5. Persist the useful state
6. Discard the noise

The important split is not “prompt vs code”.
The important split is:

- context-building tools
- action-taking tools
- validation tools

## Filesystem-first

Prefer durable files over implicit memory.

Good filesystem artifacts:

- `SPEC.md`
- `PLAN.md`
- `DECISIONS.md`
- `GOTCHAS.md`
- `VALIDATION.md`
- `NOTES.md`
- `references/*.md`
- `scripts/*.ts`
- `scripts/*.sh`
- `examples/*`

Avoid hiding important decisions only in chat.

## General-purpose tools beat over-constrained tools

Prefer tools that let the model compose:

- read files
- write files
- run tests
- search text
- inspect logs
- call small scripts
- validate outputs

Avoid inventing narrow tools unless they remove real risk or repeated boilerplate.

Bad:

- `sendCustomerApologyEmail()`
- `fixReactBug()`
- `updateAllThings()`

Better:

- filesystem-backed drafts
- explicit review gates
- small scripts with clear inputs/outputs
- validation commands

## Local-first by default

For personal or sensitive workflows, prefer:

- local files
- local search
- local indexes
- explicit sync
- inspectable state

Do not add cloud services unless they solve a specific problem.

## Progressive disclosure

Do not dump the whole world into context.

Use layers:

1. short skill description
2. short `SKILL.md`
3. targeted reference files
4. examples
5. scripts
6. generated temporary plans

The model should discover details only when the task needs them.

## Bias against magic

Prefer mechanisms a tired engineer can inspect:

- markdown files
- JSON config
- shell scripts
- TypeScript scripts
- tests
- logs
- deterministic commands

## Validation

Every agentic workflow needs a validation surface.

Examples:

- test command
- typecheck
- lint
- smoke script
- grep assertion
- golden output
- rendered screenshot
- human review checklist
- dry-run mode

No validation surface means the agent is guessing.
