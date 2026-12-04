---
name: fable-orchestration
author: Ash Coolman
version: 2.0.1
description: "Use when spawning or supervising agents, subagents or teammates, or choosing the model or effort level for one. Fires on '/fable-orchestration', 'which model should this agent use', 'should I delegate this'. SKIP: choosing the execution shape itself (solo / subagent / team / workflow) — use create-agent-team."
---

# Orchestration

Pick the cheapest setup that finishes the task, counted per finished task
(retries and re-reads included), not per token. Cost includes wall-clock
time: cheaper models are also faster, and speed is a large part of success.
When the user or prompt asks for speed, the faster model wins every tie.

## Levers, in order

1. **Effort before model.** Agent skipped a file, a test or a check → raise
   effort. Agent had the right context, clearly tried, and is still wrong
   (or confidently wrong) → move one model up. Never both at once.
2. **Model.** Route by the agent's dominant work:

| Model | Give it |
|---|---|
| Haiku | Narrow, precisely specified, checkable work: search, extraction, classification, mechanical edits. Never long agentic loops or judgment calls. |
| Sonnet | Most implementation, testing and investigation. Default for teammates. |
| Opus | Planning, design, hard debugging, implementation with open questions. |
| Fable | Architecture and decisions where ambiguity is high and a wrong call is expensive. |

   Without a speed bias, tie between two rows → try the stronger model at lower effort before the
   cheaper model at higher effort; on hard multi-step work it often finishes
   in fewer steps and costs less in total. The cheaper row wins outright only
   for narrow, high-volume, checkable work. For a route that recurs, settle
   the tie by measuring cost per finished task on the hardest tenth of real
   tasks, not the typical one.
3. **Delegation** — last, because each subagent re-reads context, re-explores
   and reports back, and you then re-read the report.

## Delegate only when

- The work is self-contained, sizeable, and can come back as a summary; or
- its raw output (logs, wide searches) would flood your context; or
- there are genuinely independent tracks to run in parallel.

Do it yourself when it takes a handful of tool calls, is one dependent chain,
or edits files another agent also edits. One subagent beats several on one
task. Writes to the same files stay with one owner.

Advisor (cheap model runs, strong model consulted) pays only on long tasks
where most turns are routine and plan quality decides the outcome. If every
turn needs the strong model, switch the main model instead.

## Brief once

A fresh subagent or teammate starts without your conversation (a fork is the
exception), and your skills are not reliably loaded unless named. The spawn
prompt carries the objective, the files, the constraints, the done
check, and which skills to load. Ask for findings with provenance, not a
transcript. Re-briefing after launch means the first brief was wrong.

## Verification

Check your own work in your own loop. Never spawn a subagent to double-check
yourself. An independent reviewer earns its cost only on high-stakes changes
(security, data integrity, irreversible actions), and only with written
pass/fail criteria, a clean context, and a different lens or model from the
author. Cap its rounds.

## Gotchas

- An agent spawned without `model` inherits yours. Set `model` on every
  spawn; an unset field is how a whole team silently runs on Opus.
- "It has built up context" never justifies the pricier model. Have it write
  a handoff file and replace it.
- Reading a background agent's output file pulls its whole transcript into
  your context. Wait for its report.
- Effort levels are calibrated per model: `high` on one model is not `high`
  on another. Re-pick effort after any model change.

Sources and conflicts behind these rules: `references/evidence.md`. Read it
only when a rule is disputed or the model lineup changes.
