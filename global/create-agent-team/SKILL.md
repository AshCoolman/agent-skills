---
name: create-agent-team
author: Ash Coolman
version: 1.1.0
description: Choose an execution shape for `/create-agent-team` or requests to spin up/orchestrate/fan out agents. Return `solo | subagent | batch | workflow | team` using Anthropic's workflow-vs-agent split and Thariq-style context hygiene; avoid babysitting loops. `team` covers orchestrated Claude Code agent teams (shared task list + mailbox, gated behind CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS) per https://code.claude.com/docs/en/agent-teams — a first-class opt-in when peers must coordinate or you want parallel speed. Also handles `/harvest-agent-team` by curating 1-5 proven golden workflow JavaScript examples from successful runs.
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
| `team` | Peers need shared task state, direct messaging, task claiming, or competing hypotheses — or you explicitly want parallel speed / to spend tokens | It is just fan-out, same-file edits, or sequential work — or the experimental flag is off |

Agent view is a manual UI option, not a schema value; map it to the closest value (`subagent` or `batch`) if mentioned. `team` additionally requires `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` (see Team Notes); if it is off, fall back to `workflow`/`subagent`.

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

Orchestrated agent teams (Anthropic docs: https://code.claude.com/docs/en/agent-teams). A `team` is a set of independent Claude Code sessions — a fixed **lead** (the main session) plus **teammates**, each with its own context window — coordinating through a **shared task list** and a **mailbox** (direct `SendMessage` between any two agents by name). Unlike subagents, which only report results back to the caller, teammates talk to each other, claim tasks, and challenge each other's findings.

**Precondition — teams are experimental and gated.** They only exist when `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` is set (env or `settings.json` `env` block). Without it, no team is set up and no teammate can spawn. Confirm the flag is on before recommending `team`; if it is off, say so and fall back to `workflow` or `subagent`. Spawning a teammate needs no setup step (v2.1.178+); the team's shared dirs are cleaned up automatically when the session ends.

**Choose `team` when peers genuinely need to coordinate — not for plain fan-out.** The docs' strongest cases: parallel review across independent lenses; competing-hypothesis debugging where teammates argue to disprove each other; new modules/features each owned by a different teammate; cross-layer changes (frontend/backend/tests) with one owner each. If workers never need to message each other, `subagent`/`batch`/`workflow` is cheaper and better.

**Speed / token-burn opt-in.** The default is still the leftmost sufficient shape (Anthropic: "for routine tasks, a single session is more cost-effective"). But when you explicitly want to go faster or spend tokens for parallel exploration, `team` is a first-class choice — say so and it is selected without re-litigating the lightest-shape rule. Token cost scales linearly with teammate count; that is the price of the parallelism, paid on purpose.

**Design a team:**
- **Lead is fixed** — the main session leads for its lifetime; you cannot promote a teammate or transfer leadership. One team per session; no nested teams (teammates cannot spawn teammates).
- **Size 3–5** for most work; aim for ~5–6 tasks per teammate. Three focused teammates beat five scattered ones. Consider `workflow` before very large teams.
- **Self-contained spawn prompts** — teammates load project context (CLAUDE.md, MCP, skills) but NOT the lead's conversation history. Put all task-specific detail in the spawn prompt.
- **Own different files.** Two teammates editing one file overwrite each other. Partition by file/glob; give each an exact scope and a `do_not_touch` set.
- **Reuse roles via subagent definitions.** Spawn a teammate "using the `<agent-type>` agent type" to inherit that definition's `tools` allowlist and `model` (its body appends to the teammate's prompt). Note: a subagent definition's `skills`/`mcpServers` frontmatter is ignored for teammates, and `background: true` subagents are not allowed from in-process teammates.
- **Plan-approval gate (optional).** For risky work, require teammates to plan in read-only mode before implementing; the lead approves/rejects. Give the lead approval criteria in the prompt (e.g. "only approve plans with test coverage").
- **Quality gates via hooks** — `TeammateIdle`, `TaskCreated`, `TaskCompleted` can exit code 2 to send feedback and keep work going.

**Run a team:**
- Tasks have states **pending / in-progress / completed** and can declare dependencies; a blocked task unblocks automatically when its dependency completes. This is the real task vocabulary — teammate status prose (`DONE`/`BLOCKED`/`CHANGED_SCOPE`) is a reporting convention layered on top, not the task state.
- Steer only on blockers or wrong direction; monitor and synthesize as findings arrive. Known failure modes to counter in your prompt: the lead sometimes starts doing the work itself ("wait for your teammates to finish"), or shuts the team down early ("keep going until all tasks are complete"), and teammates sometimes fail to mark tasks complete (nudge or update manually).
- Known limitations: `/resume` and `/rewind` do not restore in-process teammates; split-pane mode needs tmux or iTerm2 (`it2`).

## Retrieval Precondition

Before spawning anything whose result you need, confirm you can actually read that result back. A spawned agent that finishes and goes idle is not a delivered result.

- **Blocking call, blocking result.** If you need the output to continue, pass `run_in_background: false`. The report then lands in the tool result. Background agents deliver via a notification that carries no content — you get "finished", not the work.
- **Check the retrieval tool exists first.** Background delivery needs `TaskOutput` (fetch a finished agent's report) or `SendMessage` (talk to a running one). Both are deferred: run `ToolSearch("select:TaskOutput,SendMessage")` before relying on them. If neither loads, background spawning is a dead end in that session — the agent burns tokens and the report is unrecoverable.
- **`name` without `SendMessage` is decoration.** Naming an agent buys nothing unless a tool exists to address it.
- **Never reconstruct an unreachable report.** If a result cannot be retrieved, say so and re-run synchronously. Writing what the agent "would have found" is fabrication.
- **A teammate needs `SendMessage` in its tools allowlist, or it cannot deliver anything.** Teammate plain-text output is invisible to everyone; `SendMessage` is the only channel. A subagent definition with a restricted `tools:` line (e.g. `opus-reviewer` ships `Read, Glob, Grep, Bash`) will do the work, go idle, and silently discard it. `run_in_background: false` does not rescue this — the channel is missing, not the mode. Check the definition's `tools:` before spawning it as a teammate; if `SendMessage` is absent, either spawn `general-purpose` and put the role framing in the prompt, or run it as a plain subagent instead of a teammate.

Applies equally to `subagent`, `batch`, and `team`: the mailbox is what makes a team a team, so a session without `SendMessage` cannot run one — fall back to synchronous `subagent` calls and say why.

**Skills that assume a round-trip.** Some skills (e.g. `challenge`) require messaging the *same* agent a second time. Without `SendMessage` that loop cannot close. Run the reachable part — one synchronous pass, adjudicated inline — and state plainly that the confirmation round was skipped. Do not narrate a round-trip that never happened.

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
- `team`: confirm `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` first; spawn scoped teammates (3–5, disjoint files, self-contained prompts), coordinate via the shared task list + mailbox, steer on blockers, integrate outputs, run relevant checks.
