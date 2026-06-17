---
name: bisect-scope
author: Ash Coolman
version: 1.0.0
description: Turn a nebulous broad-scope ask into a precise scope manifest by interviewing one binary question at a time. Fires on vague "test/audit/review/check everything", "is this ready", "comprehensive review", "go over the whole thing" — any ask where WHAT to cover is undefined. Each split axis is a hypothesis; if the user rejects the seam, abandon it and re-cut on another. Surfaces negative space (what should exist but is absent) by default. SKIP when scope is already concrete (named files, one bug) or smaller than the interview.
---

# bisect-scope
Find the scope boundary in ~log₂(N) binary questions, not N. Each split axis is a falsifiable guess.

**The core move: bisect the UNKNOWN, not the target.** Before each question, reflect on what you do NOT yet know about scope — the open space of possibilities. Then ask the one question that cleaves that unknown into two parts, and aim for the cut that removes the most uncertainty. The pieces need not be equal, but **aim for halves at the start** (the broadest cuts) and accept lopsided cuts later as the unknown shrinks. A good question is one where either answer eliminates a large region of "things this could have meant." If both answers leave the same uncertainty standing, you picked the wrong axis — find the one that actually divides what's unknown.

## Loop
1. Pick the axis that best halves THIS target. First axis by verb: audit/review→polarity (most-missed), build/prep→ambition, fix→domain/recency.
2. **Always free text, and BRUTALLY short.** Do NOT use AskUserQuestion options to present selectable choices — options let the agent control the answer space. Output plain text with inline suggestions the user can adopt, reject, or ignore. **Exact format — emit ONLY these two lines, nothing before or after:**

   > **[One binary question — ≤15 words, one clause]?**
   > e.g. _A_ vs _B_

   **Hard limits (a violation is a failed turn, not a style nit):**
   - **One question.** One `?`. If a second `?` or an "and/also/plus" joining two asks appears, you have stacked questions — cut to the single most-halving one.
   - **One dimension.** The question probes ONE axis. No "X, and where does Y go, and is Z in?" — that is three turns, not one.
   - **≤15-word stem, ≤10-word-each suggestions.** The `e.g.` line is two labels, not two paragraphs. No "but say what you mean", no tells, no rationale, no restating the user's words back, no listing middle-cases. Those are weaving — banned.
   - **Total output ≤3 lines.** If you wrote a stanza explaining *why* you're asking, delete it. The user infers the axis from the two suggestions; that is the whole point of the format.

   The suggestions name the two poles so the user can place themselves — or reject both, combine, or reframe. Their free-text answer is the real signal. A short question gets a sharp answer; a woven one gets confusion (and re-asks the user to do your narrowing for you).
3. Read it: **clean pick / threshold point** → holds, recurse into kept region (usually new axis). **"both"** → not wrong-axis: record both halves in-scope, pivot to an axis that actually EXCLUDES; if none excludes → coverage mode. **neither/depends/re-frames** → seam wrong, drop+track, re-cut on most-orthogonal untried. **"just go"** → stop.
4. One question/turn — and ONLY the question. No preamble, no algorithm-narration, no post-amble, no reflecting the user's last answer back at them. Floor 3, cap 5. Never re-ask a settled cut. If the user's answer reframes or expands scope, absorb it silently and ask the next short cut — do not narrate what you understood.
5. **No early exit.** Even if question 1 produces a specific-sounding answer, the scope is not confirmed until ≥3 axes have been tested. A specific answer narrows one axis — the remaining axes are still unknown. The first question must be the BROADEST applicable axis (domain or polarity), not a detail-level confirmation.
6. **No AskUserQuestion.** This skill must never call AskUserQuestion. All questions are plain text output. The user replies in their next message. This prevents the agent from funneling scope through its own framing.

## Axes
polarity (exists+correct? | should-exist-but-absent: README/LICENSE/tests/error-paths/states) · altitude (architecture | line-bugs) · domain (subsystem | rest) · lifecycle (build | run) · risk (blocking | polish) · audience (user | contributor/ops) · recency (changed | whole)

## Before handoff
Surface blocking decisions INSIDE the kept region (license, naming, versions, framework) and ask them — scope = region + unresolved parameters. Then show the manifest once for go/adjust.

## Terminate (only after ≥3 questions asked)
- **Seam found:** kept region = a concrete assignable work-list (each item a file/deliverable) → manifest.
- **No seam** (≥3 axes rejected / all "both"): wants all → stop narrowing, pick one axis to ORGANISE coverage (incl. negative space), confirm, hand off.
- **"just go" before floor:** user can override the floor explicitly, but the LLM cannot self-terminate before 3 questions.

## Manifest (terse)
`Target · Mode(narrowed|coverage) · In-scope[pos/neg+egs] · Open-decisions(resolved) · Out-of-scope(why) · Cut-path · Rejected-axes` → hand to direct work / Workflow / create-agent-team. Defines scope; does not run tests.
