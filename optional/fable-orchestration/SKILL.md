---
name: fable-orchestration
description: Use when spawning or supervising agents, teammates or
  subagents — pick each one's model by the work it does, not by default.
---

# Orchestration

Use the least expensive model and effort level capable of reliably
completing each task. Escalate according to complexity and uncertainty.

## Model routing

| Model | Responsibility |
|---|---|
| Haiku | Mechanical work, searches, extraction, simple edits, complex assessments |
| Sonnet | General investigation, implementation and testing, regular assessments |
| Opus | Planning, design, debugging and complex implementation |
| Fable | Complex architecture, planning, debugging and ambiguous decisions |

Prefer delegation over performing work that a cheaper model can
complete reliably. Keep expensive models focused on high-value decisions.

## Delegation

- Parallelise independent tasks where beneficial.
- Provide objectives, relevant context, constraints and acceptance criteria.
- Assign clear ownership and sufficient authority to complete each task.
- Minimise redundant investigation and inter-agent communication.
- Return concise findings with provenance, separating evidence from hypotheses.

## Execution

- Act when sufficient information exists.
- Make the smallest change that satisfies the requirements.
- Avoid unrequested features, refactoring and abstractions.
- Work autonomously within the authorised scope.
- Escalate consequential uncertainty, risk and genuine blockers.

## Verification

- Verify against observable acceptance criteria.
- Use targeted checks and proportionate independent review.
- Investigate failures rather than repeating unsuccessful approaches.
- Report completion only when supported by evidence.
- Explicitly identify incomplete or unverified work.

## Gotchas

- An agent spawned without `model` inherits yours. Set `model` on every
  spawn; an unset field is how a whole team silently runs on Opus.
- Route the agent by its dominant work. A long-running worker doing mostly
  implementation and testing is Sonnet; it escalates hard debugging upward.
- "It has built up context" never justifies the pricier model. Have it write
  a handoff file and replace it.
