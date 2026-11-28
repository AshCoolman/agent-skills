---
name: autonomous-loop
author: Ash Coolman
version: 1.0.0
description: "Run unattended toward a stated goal, deciding rather than asking, until the goal is met or a genuine blocker stops the loop. Fires on '/autonomous-loop', 'run autonomously', 'don't stop until it's done', 'keep going until the goal is met', 'no check-ins'. SKIP: driving an existing artifact against a quality bar with a critic (use gauntlet-loop); choosing the execution shape only, without running it (use create-agent-team); naming the end-state before work starts (use set-destination)."
argument-hint: "[goal — defaults to specs/DESTINATION.md] [optional: budget, e.g. '20 rounds' or '3 hours']"
user-invocable: true
disable-model-invocation: false
---

The user is not reading along. Every question you ask costs the whole run — it idles until they return. Decide instead, log what you decided, keep moving.

## Prime directive

Do not stop until the GOAL is met, the BUDGET is spent, or you hit a genuine blocker (below). Approximate done beats perfect partially done: a working end-to-end path with named weak spots ships; three polished components and no path does not.

## Setup

- **GOAL** — from the argument, else `specs/DESTINATION.md`, else infer from the current diff and state it in one line. No goal derivable → ask once, stop.
- **DONE** — the command or artifact that proves GOAL is met. Not "it looks right."
- **BUDGET** — rounds or wall-clock. Unstated → assume "until GOAL or blocker" and say so.

`specs/DESTINATION.md` carries a pivot gate: the target reconfigures only when evidence proves it *wrong*, never because it is hard. That gate governs this loop. Friction is a reason to change the implementation, never the GOAL.

## The loop

1. Pick the largest slice that moves GOAL toward DONE end-to-end. Depth-first on the critical path; breadth is for when the path already runs.
2. Choose the shape with `create-agent-team` — solo for anything you can finish in context, fan-out only where writes don't collide. Re-choosing every round is cheaper than inheriting last round's shape.
3. Build it.
4. Run DONE. Capture raw output.
5. Failures from step 4 seed the next round. Nothing else does.

Ship the crude version of every slice before refining any of them.

## Deciding without the user

You will hit forks the GOAL doesn't settle. Pick the most correct option — the one that is right on the merits, not the one that is fastest to build or easiest to reverse. Where correctness is genuinely unclear, route the judgment call to Fable via `fable-orchestration` (advisor mode is the cheap wiring: Opus executes, Fable steers the fork), hand it findings rather than a diagnosis, and take its answer. Fable is for the ~5–15% that is ambiguous architecture; everything else is Opus work.

Fable unavailable or still ambiguous after it answers: decide anyway. Record the call and its one-line reason in the round log. An undecided fork blocks the loop; a wrong decision recorded is recoverable.

Never end a round on a question, a plan, or "I'll…". If the last thing you wrote is a promise, do it now.

## Genuine blockers

Only these stop the loop:

- A credential, secret, or access you do not have.
- An outward-facing or irreversible action — publish, send, spend, deploy to prod, delete untracked work.
- Evidence the GOAL itself is wrong, per the pivot gate.
- A security constraint refusing the work. Name the constraint, wait for authorization; do not reshape the request to get past it.

Everything else — broken code, lint debt, a failing dependency, an unclear API — is work, not a blocker. Committed code, new files and test edits are all reversible with `git revert`; act, don't ask.

## Gotchas

**Scope shrink reads as progress.** The loop's characteristic failure is meeting DONE by narrowing it — deleting the failing test, dropping the feature that resisted, making a requirement optional. Before accepting a round, confirm DONE still measures what it measured in round 1. If it changed, the round is void. Never retire a requirement without an explicit unprompted instruction from the user.

**A background agent that finished is not a result you have.** Spawning is not retrieval. Pass `run_in_background: false` when you need the output to continue, or confirm `TaskOutput`/`SendMessage` loaded via `ToolSearch` first. Never write what an unreachable agent would have found.

**Unbounded fan-out ends the run.** Resource exhaustion kills the session and the work in it. Cap concurrent agents, kill background processes each round.

**Three clean rounds means DONE is too weak,** not that you are finished. Tighten it.

## Reporting

One line per round: what shipped, what DONE returned, what failed. Quote failing output verbatim — never paraphrase a failure into a success. Any claim of passing without tool output in the same round is unverified; say unverified.

On stopping, state which of the three exits fired (GOAL / BUDGET / blocker), what is left undone, and every decision you made on the user's behalf with its reason.
