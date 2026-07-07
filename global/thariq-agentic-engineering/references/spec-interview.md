# Spec Interview

## Purpose

Use this when the user has a rough plan, vague feature, or architectural idea.

Goal: interview the user until the implementation spec is sharp enough that a fresh Claude Code session can execute it.

## Interview rule

Ask non-obvious questions.

Avoid questions where the answer can be inferred from the repo or the prompt.

Bad:

- “Should this be tested?”
- “Should the UI be user-friendly?”
- “Should we handle errors?”

Good:

- “Which state is canonical: URL, local component state, server state, or persisted storage?”
- “What should happen if the final upload request never arrives?”
- “Which existing pattern should this intentionally not follow?”
- “What is the smallest acceptable first version?”
- “What would make this implementation unsafe to merge?”
- “What should be impossible after this change?”

## Interview dimensions

Cover only relevant dimensions:

### Product behavior

- user-visible outcome
- non-goals
- edge cases
- failure states
- empty/loading states
- compatibility expectations

### Technical shape

- canonical state
- data flow
- persistence
- API boundaries
- dependency boundaries
- migration path
- rollback path

### UX

- primary path
- degraded path
- error copy
- accessibility
- mobile/desktop split
- animation/state continuity if relevant

### Safety

- destructive actions
- auth/permissions
- privacy
- rate limits
- data retention
- external services

### Validation

- unit tests
- integration tests
- smoke tests
- manual verification
- observability/logging
- performance budget

## Output spec shape

Write the result as:

```md
# Spec: <name>

## Goal

## Non-goals

## Current state

## Desired behavior

## Decisions

## Open questions

## Implementation plan

## Files likely to change

## Validation

## Gotchas

## Rollback

## Prompt for execution session
```

## Execution-session prompt

End every spec with a prompt that can be pasted into a fresh Claude Code session:

```text
Read SPEC.md. Implement only the agreed scope. Preserve existing style. Make the smallest safe change. Use subagents for noisy exploration. Validate with the commands in the spec. Stop and report if a decision contradicts the spec.
```
