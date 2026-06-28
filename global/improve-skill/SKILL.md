---
name: improve-skill
author: Ash Coolman
version: 1.0.0
description: Fires on "improve this skill", "audit this skill", "make this skill better", "/improve-skill <name|path>", or a SKILL.md handed over for review. Audits ONE existing Agent Skill and returns concrete, ranked improvements, then passes every proposal through an adversarial subagent so only changes that survive a refutation attempt are recommended. Judges against two axes: (A) does it let the agent run unbabysat — goals over step-by-step prose, no review-loops, triggers-not-summary descriptions; (B) does it follow Anthropic's skill-authoring rules — description under the 1,536-char cap, body under 500 lines, progressive disclosure via referenced files, scripts for deterministic work, no stating-the-obvious. Proposes tooling (scripts, Plop/ts-morph generators, validators) only when the skill tells the agent to hand-edit source/config that code could do deterministically. SKIP: authoring a brand-new skill from scratch (nothing to audit yet), reviewing non-skill prose or code, or assessing a plan/spec (use assess-plan).
---

# improve-skill

Audit ONE skill, return ranked improvements, and let nothing through that an
adversary can refute. The failure this skill prevents: plausible-sounding skill
advice ("add a checklist", "tighten the prose") that doesn't change agent
behaviour or, worse, makes the skill babysit. Every proposal must survive a
subagent whose job is to reject it.

## 1. Find the target skill

A `SKILL.md` path, a skill name (look under `global/<name>/`, `~/.claude/skills/<name>/`,
`.claude/skills/<name>/`), or the skill in context. None resolvable → say so, stop.
Read the SKILL.md and list its bundled files (don't read large references yet —
note they exist; that itself is evidence of progressive disclosure).

## 2. Score against the two axes

Both axes are grounded in cited sources, not taste. For each finding, quote the
exact skill line and name which rule it breaks.

### Axis A — Does it let the agent run unbabysat?

From the don't-babysit best practices ([references/best-practices-checklist.md](references/best-practices-checklist.md)):

- **Goals, not steps.** Constraints + objective beat a prescribed step-by-step. A
  skill that scripts every move in prose removes the agent's judgement.
- **No review-loop / babysitting machinery.** "Then ask the user to confirm", "have
  another agent review the plan", polling, re-validation loops → flag. Verification
  is a ladder run once, not a loop.
- **Trigger on intent, not summary.** The description answers "when should I fire?",
  written for the model — not a human-readable précis of what the skill is.
- **Don't state the obvious.** Lines restating default agent behaviour are pure token
  cost. Keep only what pushes the agent OUT of its default.
- **Dynamic output over narration.** Where the skill needs live state, inject command
  output (`!cmd` / a bundled script) so the agent sees results, not intermediate
  tool-call chatter.

### Axis B — Does it follow Anthropic's skill-authoring rules?

From Anthropic's skills docs ([references/best-practices-checklist.md](references/best-practices-checklist.md) cites the exact rules):

- **Description + when_to_use ≤ 1,536 chars** (truncated in the listing past that);
  put the key use case first.
- **Body under 500 lines**, concise — it stays in context every turn once loaded,
  so every line is recurring cost. State what to do, not how/why.
- **Progressive disclosure.** Large reference material, API specs, example
  collections live in separate files the body *references by name with a "load when
  X" cue* — not inlined.
- **Scripts for deterministic work.** Sorting, parsing, validation, repeated edits
  belong in bundled executable code (reliable, cheap), not in prose the model
  re-derives each run. State clearly whether the agent runs a file or reads it as
  reference.
- **Frontmatter hygiene.** `name` present; `context: fork` for skills whose
  intermediate work should stay out of the main context; `disable-model-invocation`
  only for manual-only workflows.

## 3. Propose tooling — only when the skill hand-edits code

**Precondition:** propose tooling ONLY if the target skill instructs the agent to
hand-edit source, config, or registries (wire a reducer, add a route, scaffold a
feature, mutate a JSON config) AND that hand-edit pattern recurs. For a
pure-prose or guideline skill, the correct output is **"no tooling proposed"** —
say so explicitly and skip to step 4. A generator proposal for a 50-line prose
skill is scope creep; the null result is the common, correct case. Do not open
the generator references unless this precondition is met.

When it is met: wherever the SKILL.md asks the agent to do by hand what code
could do deterministically — discover files, edit existing source, scaffold,
validate a shape, sort/dedup — propose the tool instead of more prose. The
bundled generator references define how to make such tools **agent-safe** (the
agent picks *what*, the tool knows *how*):

- [references/agentic-generators.md](references/agentic-generators.md) — universal
  contract: dry-run + JSON plans, refuse-don't-guess, escalation levels 1–6, result
  shapes. Load when proposing any generator/scaffolder.
- [references/agentic-generators-typescript.md](references/agentic-generators-typescript.md)
  — the TS stack: ts-morph AST wiring, Plop, Vitest fixtures. Load when the target
  project is TypeScript.

Match the proposal to the least powerful safe mechanism (a template, not an AST
transform, unless wiring existing source is genuinely needed). A tool proposal
must name: what it replaces, its escalation level, and its verification.

## 4. Adversarial gate — refute before recommending

This step is mandatory and is the point of the skill. Collect every proposal from
steps 2–3, then spawn an adversarial subagent (`general-purpose` or
`code-reviewer`) with a literal brief:

> For each proposed skill improvement below, try to REFUTE it. A proposal is
> REJECTED unless it clearly (a) changes agent behaviour for the better, not just
> the prose; (b) cites a real rule from the two sources or a concrete failure it
> prevents; (c) doesn't reintroduce babysitting, bloat, or a tool heavier than the
> job needs; (d) is worth its build/maintenance cost. Scale the bar to blast
> radius: a tooling proposal or a structural rewrite is REJECTED when you are
> unsure (high cost to get wrong); a one-line prose or description fix only needs
> to clear (a)+(b). Return per proposal: verdict (keep | drop | revise), the
> strongest counter-argument, and — if revise — the smaller version that survives.

For a large or high-stakes set, run the gate as perspective-diverse verifiers
(one for behaviour-change, one for over-engineering, one for source-fidelity) and
keep only proposals a majority clears. Feed every `revise` back once; don't
resubmit blindly.

## 5. Report

Lead with the verdict: is the skill already good, or what are the top 1–3 changes
that survived the gate. Then, ranked by behaviour-impact:

`proposal · axis(A|B|tooling) · skill line it fixes · rule/failure it cites · gate verdict(kept|revised) · the change`

Show what the adversary **dropped** and why — the rejected ideas are signal that
the skill is already sound on those points. Don't pad the report to look thorough;
a skill that needs two changes gets two.

## Done

Target skill read and its bundled files inventoried; every finding cites a quoted
skill line and a named rule from the two sources; every proposal passed through
the adversarial gate with a recorded verdict; the report leads with kept changes
and lists dropped ones. A proposal that never faced the gate is not done — gate it
before reporting.
