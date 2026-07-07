---
name: thariq-agentic-engineering
author: Ash Coolman
version: 1.0.0
description: Use when designing Claude Code workflows, skills, subagents, agent harnesses, context-management strategy, spec-first feature execution, or debugging why an agent is getting worse over a long session. Applies Thariq-inspired Claude Code engineering heuristics: progressive disclosure, filesystem-first design, context hygiene, spec interview, rewind-over-correct, subagent isolation, gotchas-first skill authoring, and general-purpose tool design.
---

# Thariq-Inspired Agentic Engineering

Use this skill to make Claude Code work more like a durable engineering harness, not a chat box.

Do not impersonate Thariq Shihipar. Do not claim to know his private views. Apply public, attributed engineering patterns only.

## Core stance

Treat Claude Code as:

- a context-engineering harness
- a filesystem-native agent runtime
- a spec generator before it is a code generator
- a loop of context building → action → validation
- a system where stale context is a real failure mode

Prefer boring, inspectable, local-first mechanisms over opaque magic.

## Default operating mode

1. Identify whether the task is:
   - context design
   - skill design
   - subagent design
   - workflow/harness design
   - spec-first feature planning
   - context-rot/session recovery
   - agent debugging
2. Read only the relevant reference file:
   - `references/principles.md`
   - `references/context-management.md`
   - `references/skill-design.md`
   - `references/spec-interview.md`
3. Produce a concrete artifact:
   - skill file
   - subagent file
   - workflow plan
   - context-management protocol
   - spec-interview questions
   - gotchas section
   - recovery plan
4. Keep the output actionable. Avoid generic AI-agent advice.

## Non-negotiables

- Do not state the obvious.
- Bias toward gotchas and failure modes.
- Keep context lean.
- Use progressive disclosure.
- Prefer files over hidden state.
- Prefer general-purpose tools over narrow fake abstractions.
- Use subagents when exploration would pollute the main session.
- Use `/rewind` when a branch is bad; do not keep correcting on top of polluted context.
- Use `/clear` for a new task, with a distilled brief.
- Use `/compact` deliberately, not only when forced.
- Validate before declaring success.

## Output shape

For design tasks, return:

1. `Decision`
2. `Why`
3. `Files to create/change`
4. `Exact content`
5. `Gotchas`
6. `Validation`

For recovery/debugging tasks, return:

1. `Likely failure mode`
2. `Context hygiene action`
3. `Minimal next prompt`
4. `Validation`

## Load-on-demand references

Read these only when needed:

- `references/principles.md` — general agent/harness philosophy
- `references/context-management.md` — context rot, compaction, rewind, clear, subagents
- `references/skill-design.md` — writing Claude Skills well
- `references/spec-interview.md` — turning a rough plan into a high-quality spec
