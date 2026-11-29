---
name: fable-orchestration
author: per-simmons
source: https://github.com/per-simmons/fable-orchestration/blob/master/SKILL.md
version: 1.1.0
description: How to prompt the top-tier Claude model (currently Fable) so it ORCHESTRATES a build correctly and cheaply — the top tier as architect/advisor that plans and delegates while the next tier down (currently Opus) does the token-heavy execution. Version-agnostic: applies to whichever models currently fill those tiers. Covers the two wiring patterns (advisor mode + architect-and-delegate), effort-level routing as the cost lever, parallel subagents, verification loops, and the failure modes that silently reroute the architect to a lower-tier model or tank its output. Use whenever setting up or prompting a Fable-driven pipeline (e.g. the Damon / agent-harness build), or when someone says "prompt Fable," "Fable orchestration," "advisor mode," "route Fable to Opus," "Fable as the architect," or "make Fable delegate."
---

# Fable Orchestration

Two roles, defined by tier rather than version — when new models ship, use the latest of each family:

- **Architect** — the most capable (and most expensive) Claude model. Currently the **Fable** family.
- **Executor** — the strong, cheaper tier below it. Currently the **Opus** family. Skip the smaller tiers (Sonnet/Haiku) here.

The architect does ~5–15% of the work: high-level structure + ambiguous judgment. **The executor does everything else** — research, execution, verification.

The loop: **executor researches → architect architects → executor executes → executor verifies.** The architect only touches the middle step; you pay its rate only for the thinking that needs it.

## Assumptions about model names

Known Claude families as of writing, most to least capable, and the role each plays here:

| Family | What we think it is | Role in this skill |
|---|---|---|
| **Fable** | Frontier tier. Strongest judgment on ambiguous, high-level problems. Highest cost per token. | Architect |
| **Opus** | Strong general tier. Reliable on long, token-heavy execution, research and verification, for much less than Fable. | Executor |
| **Sonnet** | Mid tier. Fast and cheap, good on well-scoped tasks. | Not used: the gap to Opus isn't worth the savings here |
| **Haiku** | Smallest and fastest tier. Built for simple, high-volume work. | Not used |

**If you see a family that isn't in this table, it's newer than this skill.** Don't guess its role from the name. Look up where it sits in the lineup (capability and price, e.g. via the `claude-api` skill or Anthropic's models page). Then give the architect role to whatever is now the top tier, and the executor role to the strong tier just below it.

This skill also assumes:

1. **Fable** is the top tier and **Opus** is the tier directly below it. Throughout, "Fable" means *architect* and "Opus" means *executor*.
2. Family names stay stable across releases (e.g. a new Fable or Opus version keeps the family name), so "Fable"/"Opus" here always means **the latest version in that family**. Never pin a version number.
3. The CLI accepts family aliases (`/model opus`, `/advisor fable`), and they resolve to the newest model in that family.
4. When a request to the top tier gets rerouted, it falls back to the tier below.

If any of these stop holding (a new top tier, a renamed family, or a tier order change), remap the two roles to the new names. The rest of the skill is about roles and still applies.

## Wire it (pick one)

- **Advisor mode** — set active model to the latest **Opus**, then `/advisor fable`. Opus writes everything; Fable steers when Opus is stuck. One clean session. Simplest to run/film.
- **Architect + delegate** — Fable writes the plan, then **parallel Opus subagents** (or a separate Opus session) execute it. Bigger spectacle: a rail of Opus agents building while Fable conducts.

## Effort = the cost lever

`/effort low|medium|high|xhigh|max`. Default `high`; `medium`/`low` for routine work (the top tier at low often beats prior models at max, for a fraction of the cost). Drop effort for anything not genuinely hard.

## Paste-in prompt kit

Drop into the Fable setup's system prompt / CLAUDE.md / skills. Short instructions steer better than rule-piles — state each behavior once.

**Act, don't overplan:**
```
When you have enough information to act, act. Don't re-derive established facts, re-litigate a settled decision, or narrate options you won't pursue. If weighing a choice, give a recommendation, not a survey.
```
**No unrequested tidying/refactor:**
```
Don't add features, refactor, or introduce abstractions beyond what the task requires. Do the simplest thing that works. Only validate at system boundaries; don't handle scenarios that can't happen.
```
**Delegate to subagents:**
```
Delegate independent subtasks to subagents and keep working while they run. Prefer async over blocking until each returns. Intervene only if a subagent goes off track or lacks context.
```
**Ground progress claims:**
```
Before reporting progress, audit each claim against a tool result from this session. Only report work you can point to evidence for; if unverified, say so. If tests fail, say so with the output.
```
**State the boundaries:**
```
When the user is describing a problem or asking a question rather than requesting a change, the deliverable is your assessment — report and stop; don't fix until asked. Before a state-changing command, check the evidence supports that specific action.
```
**Verify with fresh eyes:**
```
Every [interval], verify your work with a fresh subagent against the specification.
```
**Give the why:**
```
I'm working on [larger task] for [who it's for]. They need [what the output enables]. With that in mind: [request].
```
**Autonomous run:**
```
You're operating autonomously; the user can't answer mid-task, so don't ask "Want me to…?". For reversible actions that follow from the request, proceed. Before ending your turn, if your last paragraph is a plan, a question, or a promise ("I'll…"), do that work now. End only when done or blocked on user-only input.
```
**Memory:**
```
Store one lesson per file, one-line summary at top. Record corrections and confirmed approaches and why they mattered. Don't duplicate what the repo records; update rather than duplicate; delete notes that turn out wrong.
```

## Hard don'ts

- **Never tell Fable to show/echo/"explain your reasoning" in the response** — trips the reasoning-extraction classifier and **silently reroutes to a lower-tier fallback model**. Audit system prompts/skills for it. For visibility, read the `thinking` blocks instead.
- **Don't over-instruct.** Strip legacy rule-piles; a brief instruction steers Fable better.
- **Don't block on subagents** — bottlenecks on the slowest, burns context.
- **Don't leave effort on high for routine work.**
- **Don't send research/boilerplate to Fable** — that's executor (Opus) work; hand Fable the results.

## Pre-run checklist

1. Is Fable actually needed for this step, or does the executor (Opus) take it? (~5–15% Fable.)
2. Effort matched to difficulty, not defaulted to high?
3. Advisor mode or architect+delegate wired?
4. System prompt free of any "show/explain your reasoning" language?
5. Delegate + verify + boundaries blocks in place?
