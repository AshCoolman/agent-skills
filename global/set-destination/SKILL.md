---
name: set-destination
author: Ash Coolman
version: 1.0.0
description: "Name the Destination of a plan — the concrete happy-path end-state a stranger would see when the work is finished, one level below the evergreen goal and one level above the tasks. Drafts it from a plan that describes the how but never the point, then pressure-tests the draft (too high? too low? a metric not a path? would a stranger recognize it?) and writes in the pivot gate that keeps it rigid until fundamentally challenged. Writes the artifact to specs/DESTINATION.md and ships an optional Sonnet guard subagent plus an ExitPlanMode hook that auto-checks 'are we still on track?' after each plan approval. Fires on 'set the destination', 'what is this project actually for', 'state the end result', 'define the happy path', 'where is this heading', 'check the destination', 'are we still aligned', 'the plan describes work but not the point', or '/set-destination'. SKIP: auditing a plan's assumptions for correctness rather than naming its end-state; extracting requirements before any plan exists; writing acceptance tests or a task breakdown; defining the permanent high-level mission or a business KPI (that is the evergreen goal above the Destination, which this does not set)."
---

# Skill: Set Destination

A plan usually describes the *how* — the first stretch of work — and never states
the *point*: the end-state that makes the work worth doing. The **Destination** is
that point, made concrete.

It sits at one specific altitude:

- **Above the tasks.** Not "build the CSV import endpoint." That's a step.
- **Below the evergreen goal.** Not "help users manage money." That never changes
  and never gets reached — it's the mission, not a destination.
- **At the happy-path layer.** "A user drops in their bank export and sees a
  categorized spend dashboard in under a minute." A stranger could watch that
  happen and recognize the project as working.

Two properties define a good Destination:

- **It's a walkthrough, not a metric.** A description of the thing working, stated
  loosely enough that the work underneath can churn — new requirements, new
  constraints, new ideas — without the Destination moving. It names *what arrival
  looks like*, not a number to hit.
- **It's rigid until fundamentally challenged.** You do not renegotiate it every
  sprint. It holds as a fixed target — the work bends to serve it — and only
  reconfigures when new evidence proves it *wrong*, never merely because reaching
  it is *hard*.

## 1. Find the plan and its altitude

Read the plan — a `plan.md`/`spec.md`, an ExitPlanMode draft, or the plan stated
in conversation. None → say so, stop.

Locate the two anchors the Destination sits between:

- **The evergreen goal above it** — the mission that never changes. If the plan
  never states it, infer it in one line; it's the ceiling.
- **The tasks below it** — the concrete steps the plan already describes; they're
  the floor.

The Destination is the missing middle: the end-state the tasks are *for*, that
serves the goal without being the goal.

## 2. Draft the Destination

Write it as a happy-path walkthrough a stranger would recognize. Fill this shape:

> **When this works, `<who>` `<does a concrete thing>` and `<gets a concrete
> outcome>` `<within any hard bound that defines "working">`.**

Rules for the draft:

- **Concrete over abstract.** Someone unfamiliar with the plan should be able to
  picture it happening. "Sees a categorized spend dashboard," not "gains financial
  insight."
- **Loose on the how.** Name the outcome, not the mechanism. The endpoint, the
  library, the data model are all free to change underneath — don't bake them in.
- **One path, the happy one.** Not the error cases, not the edge cases. The single
  walkthrough where nothing goes wrong.
- **Never fabricate specifics.** If the plan doesn't fix a number, an actor, or a
  bound, don't invent one to look precise — write `<intention>the bound the user
  will set</intention>` and flag it as needing confirmation. A plausible fake
  target is worse than an open one.

## 3. Pressure-test the draft

Run the draft through four failure modes before showing it. Each is a question
with a fix:

- **Too high?** If the statement would still be true after a totally different
  project, it's the evergreen goal, not a destination. Pull it down until it names
  *this* end-state. (Test: "help users manage money" survives any finance app →
  too high.)
- **Too low?** If it names a single task, mechanism, or component, it's a step.
  Raise it until it names the end-state that step serves. (Test: "the CSV importer
  works" → too low; raise to what the import is *for*.)
- **A metric, not a path?** If it's a number or KPI ("cut churn 10%") rather than
  a walkthrough of the thing working, rewrite it as the happy path whose success
  the metric would measure.
- **Would a stranger recognize it?** Read it as someone who never saw the plan.
  Can they picture the moment of it working and say "yes, that's the project"? If
  not, it's too vague — add the concrete actor, action, and outcome.

Revise until all four pass. Show the before/after if a test forced a material
change — the user should see what the draft got wrong.

## 4. Write in the pivot gate

Attach the rule that keeps the Destination rigid. State it verbatim in the
artifact so future work can't quietly erode it:

> **This Destination is a fixed target. It reconfigures only when new evidence
> makes it WRONG — a core assumption proved false, a constraint made it
> impossible, or the user turns out not to want it. It does NOT reconfigure
> because reaching it is hard, slow, expensive, or annoying. Difficulty is a
> reason to fix the work, not to move the target.**

This is the load-bearing rule. When later work hits friction, the reflex is to
soften the Destination to make the friction go away — that's the failure. The
gate refuses it: a hard path is not a challenged Destination. Only *invalidation*
— evidence the target is wrong — reopens it. Enforce this at every future pivot,
not just at authoring time.

## Report

Write the artifact to **`specs/DESTINATION.md`** (create `specs/` if absent) —
this fixed path is what the standing guard keys on. If the project genuinely has
no `specs/` convention and the user prefers the Destination at the top of the plan
instead, say so and put it there, but note the guard won't auto-fire without the
file at the known path.

```
## Destination

When this works, <the happy-path walkthrough>.

<Pivot gate, verbatim.>
```

Then show the same content to the user in the reply. Below it, briefly:

- **Altitude check** — the evergreen goal above and a task from below, so the
  reader can see the Destination sits correctly between them.
- **Pressure-test results** — which of the four tests the draft failed and how you
  fixed it, or "passed clean" if none.
- **Open specifics** — any `<intention>` placeholders the user must fill before the
  Destination is real. Lead with these; an unfilled bound means the Destination
  isn't set yet.

## Done

The Destination is stated as a concrete happy-path walkthrough a stranger would
recognize; it sits provably between the evergreen goal and the tasks (both named);
all four pressure-tests pass; the pivot gate is written in verbatim; and every
invented specific is either sourced from the plan or flagged as an open
`<intention>`. If any of these is missing, the Destination is not set — finish it
before reporting.

## Standing guard (optional, opt-in)

Setting the Destination is one-shot. Keeping work on it is a standing check: after
each big design decision, does the plan still serve the Destination — or did it
drift, or surface evidence the Destination is now wrong? This skill ships two
pieces for that, both under its own directory:

- **`agents/destination-guard.md`** — a read-only Sonnet subagent that reads
  `specs/DESTINATION.md` and a just-approved plan and returns one verdict:
  `ALIGNED`, `DRIFT` (fix the work), or `MAY_BE_INVALID` (the target may need
  reconfiguring — with evidence). It enforces the same pivot gate: difficulty is
  not invalidation. Invoke it any time by asking to "check the destination."
- **`hooks/on-plan-approved.sh`** — a `PostToolUse` hook matched to `ExitPlanMode`.
  It fires when a plan is approved, stays completely silent if the project has no
  `specs/DESTINATION.md`, and otherwise asks the session to run the guard against
  the plan just approved. This is the "auto-check after every big design" trigger —
  imperfect by design (it catches plan-mode approvals, not every possible
  decision), which is enough.

**Registering the hook changes what runs automatically, so it needs the user's
explicit yes — never wire it silently.** Registration adds this to the user's
Claude Code `settings.json` (`~/.claude/settings.json` for all projects, or the
project's `.claude/settings.json` for one repo):

```json
"hooks": {
  "PostToolUse": [
    { "matcher": "ExitPlanMode",
      "hooks": [ { "type": "command",
        "command": "$HOME/.claude/skills/set-destination/hooks/on-plan-approved.sh" } ] }
  ]
}
```

Editing `settings.json` is a configuration change: show the user the exact diff and
get an explicit yes before applying it. Without registration, the guard still works
on demand — you just invoke it by hand instead of it firing on plan approval.
