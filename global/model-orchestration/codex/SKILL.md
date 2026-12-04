---
name: model-orchestration
description: Route authorized Codex delegation to frontier, strong, balanced, or fast model tiers and pick the effort level, according to task difficulty, risk, and context needs. Use when planning model-aware agent work, not for ordinary solo tasks.
metadata:
  version: 1.1.0
---

# Model orchestration

Use a capability tier, not a model brand, so this policy can be remapped as the
available model catalog changes. Only choose a configured model identifier.

| Tier | Current Codex mapping | Best fit |
|---|---|---|
| frontier | astra | Overall approach, high-impact or ambiguous architecture, alignment calls |
| strong | sol | Software design, hard debugging, security-critical reasoning, cross-system integration |
| balanced | terra | Complex implementation, code review, focused research, test repair |
| fast | luna | Precisely specified work: inventory, extraction, mechanical edits, narrow checks. Not long agentic loops or judgment calls. |

Pick the cheapest setup that finishes the task, counted per finished task
(retries included), not per token. Tie between two tiers → the cheaper one,
unless the task is hard and multi-step, where a stronger tier often finishes in
fewer steps and costs less in total.

Adjust effort before tier. A subagent that skipped a file or a check needs more
effort; one that had the right context, clearly tried, and is still wrong
needs one tier up. Escalate only that bounded subtask; do not rerun the whole
task at a stronger tier.

Delegate only work that is self-contained, sizeable, and can return as a
summary, or read-heavy work (exploration, triage, tests) whose raw output would
flood the lead's context. Work that takes a handful of tool calls, forms one
dependent chain, or changes shared design or the same files stays with one
owner. Children do not share the lead's state: the launch context carries the
objective, files, constraints and done check. Retrieve the result before
depending on it, and confirm the child ran on the requested model and effort.

Check your own work in your own loop; never launch a subagent to double-check
yourself. Keep final integration and irreversible decisions with the lead. Use
an independent reviewer (strong or frontier tier, clean context, written
pass/fail criteria, capped rounds) only where security, data integrity, or
irreversible actions are at stake.

State the routing briefly for non-trivial launches: task, tier, effort, reason,
and done check. Model selection never grants additional authority for
external, destructive, or costly actions.
