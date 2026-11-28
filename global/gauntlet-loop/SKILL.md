---
name: gauntlet-loop
author: Ash Coolman
version: 1.2.0
description: "Drive work to a quality bar by iterating: parallel builders under an ownership contract, an independent critic that judges against a named reference, and a measurement the critic cannot fake — repeating until the human stops it or the budget hits. Fires on '/gauntlet-loop', 'run a gauntlet', 'loop until it's good', 'iterate this to production quality'. SKIP: one bounded adversarial pass (use challenge); auditing a plan before building (use assess-plan); anything without a checkable success signal."
argument-hint: "[what to drive] [optional: against REFERENCE] [optional: budget, e.g. '10 rounds' or '2 hours']"
user-invocable: true
disable-model-invocation: false
---

Quality becomes a function of runtime when four things hold: parallel builders that cannot clobber each other, a **separate** critic, a measurement the critic cannot argue with, and a bar nobody is allowed to lower. Remove any one and the loop degrades into self-congratulation.

## Setup

Infer from the repo and the request; ask only what you cannot derive.

- **TARGET** — what's being driven. From the argument, current diff, or topic.
- **REFERENCE** — the named bar. A shipped competitor, a spec, a golden output, a performance budget, a rival implementation. Nameable and external, so "better" cannot be redefined mid-loop.
- **MEASURE** — the command or artifact the critic reads. Test output, benchmark p99, screenshot, diff, profiler trace, `curl` response.
- **BUDGET** — rounds, wall-clock, or "until I stop you".

**The one question worth asking.** If no MEASURE exists — nothing produces a checkable signal — ask for it in one line and stop. A critic reading only its own prose has no gradient and will run forever producing nothing. Everything else you may assume and state.

State the frame once, then work. Do not ask permission per round:

```text
Gauntlet: <TARGET> against <REFERENCE>, measured by <MEASURE>. Budget: <BUDGET>.
```

## Before round 1

**Write the ownership contract.** Parallel agents editing a shared tree clobber each other; a written contract is what makes fan-out safe. It is the only coordination mechanism the builders get, so it must state: what each agent owns and may not touch outside (a directory, a set of files, a section), how the parts reach each other across those boundaries without depending on each other's internals, what nobody may add (new dependencies, network calls, schema changes), and any rule the measurement depends on — fixed seeds, frozen clocks, pinned fixture data. One file, written once, read by every agent before it writes code.

**Prove MEASURE is reproducible.** Run it twice on unchanged input and confirm the results match. If they don't, fix that first — every difference you later attribute to your changes is noise until this holds. State leaks between runs are the usual cause.

## The loop

1. **Fan out.** Dispatch parallel subagents in a single message, one per owned area from the contract. Split by area, not by "try three variants of the same thing" unless you intend to select between them.
2. **Measure.** Run MEASURE and capture raw output. The critic reads this — never the builders' summaries of what they did.
3. **Critique, separately.** A subagent with **no knowledge of what changed or why** grades the measured output against REFERENCE. Its brief says what to check, never what was attempted. Builders never grade their own work.
4. **Compare against the reference where the artifact is perceptual.** Put output and reference side by side and ask which is better and why. Withhold which is which if the medium allows it; a critic that knows which is yours will flatter it.
5. **Feed failures back.** Only the critic's failures seed the next round. Fix causes, not the measurement.
6. **Repeat until the budget hits or the human stops.** Never stop at "good enough" — that is the human's call.

## Gotchas

**Pegging the measure is the characteristic failure.** Every degenerate round looks like progress: tests pass because a case was deleted, latency improves because the workload shrank, the eval scores higher because the hard prompts were dropped, the diff shrinks because the check was narrowed. Before accepting a round, confirm MEASURE still measures what it did in round 1. If it changed, the round is void.

**Aggregate numbers hide the defect.** Report distributions and tail percentiles, not means, and attribute each outlier to a cause — the worst 1% is usually where the real failure lives, and averaging it away is how a broken artifact passes. If a measurement disagrees with observed reality, the measurement is wrong, and fixing it outranks the current round. (Upstream, a median that looked healthy hid stalls an order of magnitude worse, visible only at p95/p99 with per-outlier attribution.)

**State leaks between runs.** Reusing one session, process, or database across measurements carries state forward — caches, connection pools, memoized results, accumulated rows — so every run after the first differs from the first. Isolate each measurement and give it a fixed amount of work before sampling.

**A critic that never fails has stopped working.** Three consecutive clean rounds means the bar is too low or the critic drifted into helpfulness. Raise the reference or re-brief it. Never soften a critic to close the loop.

**The loop is not the deliverable.** Rounds spent on scoreboards, state files, and round ledgers are rounds not spent on TARGET. Build the contract and the measurement, once each, then stop building infrastructure.

**Cost is real.** Fan-out multiplies spend per round. Never launch an unbounded loop without a stated budget, and never leave background processes running after the round that spawned them.

## Reporting

Per round, one line: what changed, what MEASURE returned, what the critic rejected. On stopping: round count, final measured position against REFERENCE, what remains failing. Quote critic output verbatim — never paraphrase a failure into a success.

## Provenance

The aim prompt is Matt Shumer's, verbatim in [Claude-of-Duty](https://github.com/mshumer/Claude-of-Duty)`/prompt.md` (~2.8k stars two days after release). The "gauntlet loop" packaging is [duolahypercho/gauntlet-loop](https://github.com/duolahypercho/gauntlet-loop) (14 stars, one day old, largely unvetted); it is games-only and forbids building capture harnesses.

This skill inverts that, because the upstream repo — 64,968 lines across 144 files — says "the interesting part of this repo is arguably the harness, not the game" and ships 17 measurement tools plus an `ARCHITECTURE.md` it calls "the only coordination mechanism." Both of its recorded findings were cases where **the measurement invalidated earlier results**. The rigor lives in the contract and the instrumentation, not in the adjectives.

Verified by reading the source: `tools/profile.mjs` (percentile distribution, per-hitch attribution, real gameplay at true DPR), `tools/baseline.mjs` (per-run isolation and fixed frame budget for reproducibility), `tools/imagediff.mjs` (exits non-zero on any moved pixel), `ARCHITECTURE.md` (directory ownership, runtime lookup instead of imports, seeded RNG).

Two caveats. The prompt says compare "blind," but **no blind-comparison tool exists** in the repo — that step is human-run, not automated, and step 4 above reflects this. And the repo carries an open, unresolved allegation that some code was lifted from an existing project, so treat its quality claims as unverified.
