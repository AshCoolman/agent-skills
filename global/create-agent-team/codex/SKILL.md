---
name: create-agent-team
description: Choose the lightest effective Codex execution shape for requests to delegate, fan out, or coordinate agent work. Use for `/create-agent-team` or when deciding between solo work, subagents, a batch, a workflow, or a collaborating team.
metadata:
  version: 1.0.0
---

# /create-agent-team

Choose a Codex-native execution shape, then execute it only when delegation is
permitted by the user and current instructions.

```yaml
recommendation: solo | subagent | batch | workflow | team
```

## Choose the smallest sufficient shape

| Shape | Use when | Avoid when |
|---|---|---|
| `solo` | The main agent can complete and verify the work with its working context | The investigation would materially flood context or has clearly independent parts |
| `subagent` | One bounded investigation, implementation, or review can return a concise result | Workers need to coordinate directly or edit overlapping files |
| `batch` | The same independent action applies to known items | Work branches, shares state, or needs intermediate judgment |
| `workflow` | A repeatable scripted process needs explicit stages, state, or retries | A small number of agents can complete isolated pieces more simply |
| `team` | Several peers need shared workspace context, task ownership, or direct messages | The task is ordinary fan-out, sequential, or likely to cause file conflicts |

Prefer the leftmost adequate option. Do not create a manager layer, agents that
only review plans, or polling loops. Each worker needs a bounded scope, a done
condition, a blocker format, and a verification expectation.

## Codex collaboration

When collaboration tools are available, give every agent an independent,
file-disjoint responsibility. Codex agents share the workspace, so concurrent
writes to the same file can overwrite each other. State the owned paths (and
`do_not_touch` paths where useful) in each task.

- Use a subagent for a single bounded result. Ask it to report conclusions and
  evidence, not a stream of status updates.
- Use a team only when peers must exchange findings or coordinate dependencies.
  Give each agent a stable task name and use direct messages for handoffs or
  blockers.
- Keep the lead responsible for integration and final verification. Do not
  assume an agent's completion notification includes its full findings; retrieve
  or request the result through an available channel before relying on it.
- If collaboration tools are unavailable, or current instructions prohibit
  delegation, stay solo and say so only when that changes the requested result.

## Launch and stop

State the chosen shape and a one-line reason before launching non-trivial
delegation. For costly, destructive, external, or unusually large work, get
the user's approval before launching.

Run the cheapest relevant verification, fix concrete blockers once, rerun the
focused check, then report residual risk. Stop when the stated done condition
and relevant evidence are satisfied.
