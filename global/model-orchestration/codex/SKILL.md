---
name: model-orchestration
description: Route authorized Codex delegation to frontier, balanced, or fast model tiers according to task difficulty, risk, and context needs. Use when planning model-aware agent work, not for ordinary solo tasks.
metadata:
  version: 1.0.0
---

# Model orchestration

Use a capability tier, not a model brand, so this policy can be remapped as the
available model catalog changes. Only choose a configured model identifier.

| Tier | Current Codex mapping | Best fit |
|---|---|---|
| frontier | astra | High impact, Overall approach, ambiguous architecture, deep debugging, alignment |
| strong | sol | Software design, debugging, security-critical reasoning, or cross-system integration |
| balanced | terra | Complex implementation, code review, focused research, and test repair |
| fast | luna | Normal implementation, Inventory, repetitive extraction, mechanical edits, and narrow independent checks |

Start with the cheapest tier that can make the decision reliably. Escalate one
bounded subtask when evidence shows the lower tier is stuck; do not rerun the
whole task at a stronger tier. Keep final integration, irreversible decisions,
and verification with the lead or a frontier reviewer where the risk warrants
it.

Delegate only when authorized and when tasks have disjoint file ownership. A
task that changes shared design or the same files stays with one owner. When
selecting an override for a Codex subagent, use the available collaboration tool
with an explicit model and an independent launch context; retrieve the result
before depending on it.

State the routing briefly for non-trivial launches: task, tier, reason, and
done check. Model selection never grants additional authority for external,
destructive, or costly actions.
