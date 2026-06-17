---
name: assess-plan
author: Ash Coolman
version: 1.1.0
description: "Audit a written plan or spec for its load-bearing claims — the inferred or invented ones (not the stated or observed ones) whose being wrong would change the plan's direction — and validate each against primary evidence. Enumerate, don't sample: every load-bearing claim and risk surface dispositioned, coverage shown not asserted. Fires on 'assess the plan', 'audit the plan', 'check my assumptions', 'is this plan grounded', 'is this plan sound', 'review my plan before I build it', '/assess-plan', or a finished `specs/**/plan.md`, `**/PLAN.md`, `specs/**/spec.md`, or ExitPlanMode draft handed over for review. SKIP: interactive Q&A stress-testing (use grill-me / grill-with-docs); extracting intent before any plan exists (use interview-me / idea-refine); reviewing code or diffs rather than a written plan (use code-review-and-quality / verify-change); generating a capability summary (use bdd-description); generic programming questions; skill and hook authoring under `templates/**` and `.claude/**`."
---

# Skill: Assess Plan

A plan's direction rests on a few load-bearing claims. The grounded ones (stated
or observed) are fine; the risk is the inferred or invented ones that, if wrong,
send the plan the wrong way. Find those, validate those. Method: **enumerate,
don't sample** — a sampled review doesn't converge, it just gets re-run until it
does.

## 1. Find the plan

Current ExitPlanMode draft, a `plan.md`/`spec.md`, or the plan stated in
conversation. None → say so, stop.

## 2. Tag each claim by provenance

For every constraint, compromise, assumption, or "we'll do X because Y":

- **stated** — user said it (request, prior turn). Grounded.
- **observed** — repo/docs/tools show it. Grounded.
- **inferred** — a leap from real context; could be wrong.
- **invented** — no traceable source; the agent added it.

Keep only **inferred** + **invented**. Drop stated/observed.

## 3. Filter to load-bearing

Keep only claims where being wrong **changes the plan's direction** —
architecture, approach, scope, an irreversible/expensive step, a hard
requirement. One sentence each on why it's load-bearing. Drop cosmetic guesses
(naming, formatting, a default trivial to flip later). If nothing survives, say
so — the plan is grounded where it matters. Stop.

## 4. Enumerate the risk surfaces

Name each finite surface the plan touches — anything it changes, re-runs,
reorders, or assumes. Enumerate each surface *whole*: list every item, leave
none implicit. A surface half-listed is a surface not audited.

## 5. Validate each surviving claim and surface item

Pick the cheapest check that settles it, and quote the evidence — the actual
source, system, doc, or data, not the plan's own text:

- **Cheap** (one read/grep/glob/`gh`/web fetch, or you already know): do it
  inline now.
- **Expensive AND load-bearing** (multi-file tracing, a build/test run, deep doc
  research): spawn ONE sub-agent per claim with a literal-quoted brief —
  "Confirm or refute: <claim>. Evidence only." Use `Explore` for read-only
  tracing, `general-purpose` if it must run something.

Disposition every item: **verified** / **needs fix** (state the fix) /
**accepted with reason**. Don't spawn for what one tool call answers; don't skip
validation because it's expensive — that's exactly when wrong is costly.

## 6. Sampling sweep

End with one pass over the enumeration itself: what *class* of issue would these
surfaces miss? Name the blind spot the chosen surfaces don't cover.

## Report

Show the inventory — coverage must be countable, not asserted. Per claim, one
block:

`claim · provenance(inferred|invented) · why load-bearing · disposition(verified|needs-fix|accepted) · if-wrong impact`

Per risk surface: the surface named, every item listed, each item dispositioned.
Lead with needs-fix/unverifiable claims — that is where the plan gets
revisited. Close with the sampling sweep and a verdict: revise the plan, or
proceed.

## Done

Every load-bearing claim tagged, filtered, and validated against quoted primary
evidence; every risk surface enumerated whole with every item dispositioned;
the sampling sweep stated. If any enumerated item is left without a disposition,
the audit is not done — finish it before reporting.
