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
- **Don't send research/boilerplate to Fable** — that's executor (Opus) work; hand Fable the findings. Findings are not conclusions: see below.

## Long delegated runs: keep the conductor cold

Every message to the lead re-reads the lead's whole context, so one chatty agent costs more than
its own work. A 2026-11-22 run burned 30% of a weekly quota overnight and moved zero tasks to Done
for this reason.

- **Hand authority down at spawn, not on request.** The brief names the AC and the single proof
  that ticks it. It sets the terminal action ("tick on evidence, write the summary, set Done"),
  and it gives standing decisions: shared-resource rules, review policy, what needs the user. An
  agent that must ask the lead for a build slot or a choice turns the lead into a serial bottleneck.
- **Shared resources go through a file or a command, never the lead.** Use a lock file, a
  `pgrep` cap or a RULES file that agents read themselves.
- **Agents send one message: done, or blocked on something only the user can do.** No acks,
  "noted", progress or idle echoes. The lead replies to none of these; silence is the default.
- **Proof budget is per AC, not per commit.** Name one decisive proof and run one adversarial
  review on the final diff, only where security or integrity is touched. No suite sweeps, no
  mutation tests unless a reviewer asked for them. Note off-path defects in one line and leave them.
- **Done is mechanical and checked where the user looks.** Confirm the ticks are on the surface
  the user reads (for example the board's working copy, not only master), and that the cited
  artifact is in the tree.
- **Size the team to the tasks, one owner per task.** A pool of agents per sub-slice re-derives
  context N times.

## What the researcher hands over

Fable anchors hard on whatever framing arrives with the facts. A subagent that diagnoses
before reporting can commit Fable to a wrong branch that it will then architect around —
so the handoff is findings-first, opinions small and labelled.

**Send: raw findings, with provenance.** Command output, file contents, line references,
process command lines, timestamps, what a log did *and did not* contain. Anything a second
agent could re-derive by running the same commands. Cite where each came from — an
unattributed fact cannot be checked.

**Send: the user's complaint verbatim.** Never a paraphrase of what they probably meant. If
the symptom is unclear, say it is unclear and ask; a fabricated symptom is the most
expensive thing you can hand over.

**Send, but demarcate: small opinions.** A researcher who noticed something genuinely
useful should not have to suppress it. Mark it, keep it to one sentence, and make it
droppable:

```
FINDINGS
  - <fact> (source: <command / file:line>)
  - <fact> (source: ...)
  - Looked for X, did not find it.

OPINION (low confidence, discard freely)
  - <one sentence>
```

**Don't send: a diagnosis.** "The main scene is wrong", "the binary is stale", "the cause is
X" — these are the architecture call, which is Fable's job. Narrowing to one cause before
Fable sees the evidence throws away the alternatives it would have weighed.

**Don't send: absence framed as proof.** "No errors in the log" is a finding; "so the shader
compiled" is a conclusion, and often wrong.

Rule of thumb: if removing every opinion from the handoff would leave Fable unable to act,
too little was researched. If removing them changes the answer, too much was concluded.

## Pre-run checklist

1. Is Fable actually needed for this step, or does the executor (Opus) take it? (~5–15% Fable.)
2. Effort matched to difficulty, not defaulted to high?
3. Advisor mode or architect+delegate wired?
4. System prompt free of any "show/explain your reasoning" language?
5. Delegate + verify + boundaries blocks in place?
5a. Does each brief carry its own terminal action, its standing decisions and the one-message rule, so the lead never relays?
6. Handoff is findings-first, with opinions labelled and droppable?
