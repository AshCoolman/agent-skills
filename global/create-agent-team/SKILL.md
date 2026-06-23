---
name: create-agent-team
author: Ash Coolman
version: 1.0.0
description: Choose an execution shape for `/create-agent-team` or requests to spin up/orchestrate/fan out agents. Return `solo | subagent | batch | workflow | team` using Anthropic's workflow-vs-agent split and Thariq-style context hygiene; avoid babysitting loops. Also handles `/harvest-agent-team` by curating 1-5 proven golden workflow JavaScript examples from successful runs.
---

# /create-agent-team

Main session chooses and launches the lightest useful shape:

```yaml
recommendation: solo | subagent | batch | workflow | team
```

Read only as needed:

- `~/.claude/skills/create-agent-team/playbook.md` for schema, workflow/team design, or architect brief.

## Core Rules

- Start simple. Add orchestration only when it improves outcome or context hygiene.
- Do work, not coordination. Avoid manager layers, generic roles, polling, and review loops.
- Use Thariq's context test: if the parent needs only the conclusion, delegate noisy exploration to a subagent/workflow worker; if it needs the working state, stay solo.
- Direct user instructions, observed evidence, and failing checks override agent-invented contracts/plans unless that creates real safety, security, data, legal, destructive, or external-action risk.
- For bounded corrections, make the smallest domain-appropriate change and verify directly.
- Every non-solo shape needs: scope, done condition, blocker format, and verification.

## Efficacy Guardrails

- Decide after one focused local scan. If two shapes fit, pick the leftmost sufficient one in the taxonomy.
- Do not re-litigate shape, plan, or scope unless new evidence shows collision, risk, or blocker.
- No "review the plan" agents. Agents either produce work, evidence, or a concrete blocker.
- Verification is a ladder, not a loop: run the cheapest relevant check first, fix blockers once, rerun focused checks once, then stop or report residual risk.
- Stop when done condition + relevant evidence are satisfied. Do not spend tokens seeking extra confidence.

## Shape Taxonomy

| Shape | Use when | Avoid when |
|---|---|---|
| `solo` | Main session can finish and needs the working context | Work would flood context or clearly parallelizes |
| `subagent` | Intermediate output is disposable; one bounded result matters | Workers need shared state/direct communication |
| `batch` | Same action over known independent items | Branching/loops/cross-checks are needed |
| `workflow` | The plan belongs in code: phases, routing, fan-out, loops, voting, intermediate state | A few peer workers need to negotiate |
| `team` | Peers need shared task state, direct messaging, task claiming, or competing hypotheses | It is just fan-out, same-file edits, or sequential work |

Agent view is a manual UI option, not a schema value; map it to the closest value (`subagent` or `batch`) if mentioned.

## Routing Axes

Ask:

1. Can main session complete and verify this cleanly? -> `solo`
2. Is the tool-output trail disposable? -> `subagent`
3. Is it repeated same-shaped work over known items? -> `batch`
4. Can orchestration be encoded as code? -> `workflow`
5. Do peers need shared state or direct messages? -> `team`
6. Will writes collide? -> `solo`, staged work, or `workflow` with worktree isolation

For expensive, destructive, outward-facing, or unusually large launches, summarize shape/cost and ask before running.

## Workflow Notes

Use Anthropic-sourced pattern names only: `prompt-chaining`, `routing`, `parallelization-sectioning`, `parallelization-voting`, `orchestrator-workers`, `evaluator-optimizer`, or `composite`.

Golden workflow JS is harvested only on `/harvest-agent-team`. Keep 1-5 proven examples under `~/.claude/skills/create-agent-team/workflows/golden/`; resist adding more. A candidate earns a slot only if it is actual JS from a successful or user-approved run, broadly reusable, safer/faster than rebuilding, and free of secrets or one-off external actions. If there are already 5, replace a weaker example or decline. Do not invent JS. Do not list/read/apply golden examples unless the user asks for saved patterns/templates, asks to reuse prior workflow code, or invokes `/harvest-agent-team`.

Verifier/judge outputs must be structured, not bare booleans:

```yaml
verdict: pass | pass_with_warnings | blocked
findings:
  - severity: blocking | warning | suggestion
    what: <defect>
    where: <location>
    suggested_fix: <fix>
```

If a gate sends work back, feed `suggested_fix` into the next round. No blind resubmission.

## Team Notes

Teams are for coordinated peer work.

- Main session is the lead unless the platform requires otherwise.
- Size to work and cost; consider `workflow` before very large teams.
- Teammates need self-contained prompts because they do not inherit lead history.
- Give exact scopes/deliverables; avoid generic roles unless tied to concrete ownership.
- Let teammates run to `DONE`, `BLOCKED`, or `CHANGED_SCOPE`; steer only on blockers or wrong direction.

## Optional Architect

Do not spawn an architect for obvious `solo`, `subagent`, or `batch`.

Spawn `agent-architect` only if workflow/team shape is plausible and local scan did not reveal safe partitions. Cap at 2 `ASK`/`READ` rounds; if it stalls, decide locally.

Architect brief:

> Choose the lightest valid recommendation from `solo | subagent | batch | workflow | team`. Use `~/.claude/skills/create-agent-team/playbook.md` schema. Return one launchable config, not alternatives. Workflows are predefined code paths; teams are peers with shared state/messaging. Do not launch agents. Do not read saved JavaScript templates unless the user explicitly asked to use/list saved patterns. Ask at most 2 single-question `ASK:`/`READ:` rounds; otherwise decide with caveats.

## Launch

State:

```text
Shape: <solo|subagent|batch|workflow|team>. Reason: <one line>.
```

Then execute:

- `solo`: work inline and verify.
- `subagent`: one bounded worker unless independent perspectives justify more.
- `batch`: run the loop/batch over known isolated items.
- `workflow`: build/run the script with patterns, schemas, barriers, verification, and round caps. Do not retain it unless `/harvest-agent-team` is invoked.
- `team`: launch scoped teammates, integrate outputs, run relevant checks.
