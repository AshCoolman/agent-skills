---
name: bottom-line
author: Ash Coolman
version: 3.2.0
description: Snapshot this session's recent exchanges to ~/.claude/bottom-line-requests, then walk a no-context reader through the pending decisions one at a time, each asked as a plain self-contained prose question adapted to the prior answer. Use when the user invokes /bottom-line or asks to "bottom line this for a low-context human".
argument-hint: "[N exchanges — defaults to 3]"
user-invocable: true
disable-model-invocation: false
---

# Bottom Line

Snapshot the recent exchanges, then drive the pending decisions **one at a time** — ask, wait, adapt, ask the next.

Read this file every invocation, including the second and third in a row. Working from memory of these rules is how the format gets lost: `record.sh` is step 1, not the whole skill.

## Steps

1. **Record.** `bash ~/.claude/skills/bottom-line/record.sh "${ARGUMENTS:-3}"` — prints the path of the markdown file it wrote (last N human+assistant text exchanges).
2. **Read** that file.
3. **Drop what isn't theirs.** For each candidate decision apply the reversibility test: if `git revert` or deleting a file you just wrote undoes it, it is YOURS — do it, silently, before you respond. Verification steps, probes, snapshots, and test runs are never questions. Only what git can't reach (pushing, publishing, sending, spending, prod, deleting untracked work) or what is genuinely out of scope survives to step 4. If nothing survives, do the work and report it — `/bottom-line` with no real question is a no-op, not an excuse to invent one.
4. **Extract** the survivors, ordered by which blocks the reader soonest — NOT by the order you discovered them. Your own investigation order is almost always wrong. Each gets a recommended pick.
5. **Ask them one by one** (loop below).
6. **Append** the resolved decisions + answers to the same file under a `## Bottom line` heading.

## The one-by-one loop

For each pending decision, in order:

- **Ask ONE plain open question, in prose.** One question per turn, so the turn genuinely blocks on the reader. Default to prose, NOT `AskUserQuestion` — its fixed options usually miss the real answer, and a bare option label ("banner?", "selection.md?") reads as jargon the reader can't decode. Reserve `AskUserQuestion` for a genuine closed binary or a closed enum from the code; the moment an answer signals an option was wrong or missing, switch to prose and never re-offer the menu.
- State your recommended pick in one short clause, then the question. No rationale unless it changes the answer.
- **Wait for the answer. Read it.** Then decide the next question:
  - The answer may resolve, reorder, or delete a later decision — drop or rewrite it before asking.
  - The answer may spawn a new decision — insert it next.
  - If the answer fully unblocks the work, **stop asking** and act. Do not ask remaining questions out of habit.

One decision in flight at a time. Never batch. Never pre-ask a question whose relevance depends on an answer you don't have yet.

## Write each question for a reader with zero context

The reader reacts to THIS question alone — not your files, not the thread. Every question must stand on its own:

- **Name the thing in plain words; never a bare referent.** Not "Banner contracts/selection.md?" but "Should I add an 'obsolete — see the new design' warning to the top of the old selection-contract file?" If a low-context reader can't say what a noun points to from the question alone, replace it with plain language.
- **Translate file/code mechanics to meaning.** Say "the old selection-contract file", not `contracts/selection.md`; say "the warning note at the top", not "the banner". Filenames, function names, and your private working terms are not the shared vocabulary.
- **Self-test before sending:** if the reader could reply "huh? what does that mean?", the question named a referent instead of the thing. Rewrite it.

## Budget — per question, hard caps

- The question itself ≤ 25 words, but never sacrifice a plain noun to hit the count — clarity wins over brevity. If you must choose, ask the longer self-contained question.
- One short clause for the recommended pick. No rationale unless it changes the answer.
- Short and complete are not a tradeoff to split — the target is everything they need and nothing they don't, in two or three sentences. Cut what they already know and what they'd never act on; keep every fact the choice turns on. Length is the symptom, not the dial.
- No preamble — no "here's the first decision", no recap of how we got here. Just the recommendation clause + the question.
- If you fall back to `AskUserQuestion`: recommended option first with " (Recommended)"; labels ≤ 6 words; descriptions ≤ 25 words and written in plain language, not filenames.

## Banned — these caused the bloat this skill exists to kill

- Dumping all decisions at once. The whole point of v3 is one at a time.
- Restating what happened. The reader does not care how you got here.
- "What saying yes unblocks", "what I need from you", "here's the thing" — throat-clearing.
- A closing line that repeats decisions already answered.
- Narrating the skill itself: "I'll record the exchanges first", "the decision list is unchanged", "let me fix the question". The reader sees the question, never your process.
- Any tool call between asking and their answer. Do your investigating BEFORE you ask (step 3); once the question is out, the turn is over — running a probe or a test after it means you asked a question you could have answered.

## The response IS the question

A `/bottom-line` turn emits exactly two things: one short recommendation clause, then one question ≤25 words. Nothing precedes them. No sentence about what you did, are doing, or noticed.

Self-test before sending: delete every sentence that is not the recommendation or the question. If anything was deleted, you were about to break the format — send only what survives.

## Re-invocation means the question was wrong

If they invoke `/bottom-line` again with your question still unanswered, the question failed — do NOT repeat it and do NOT explain why you asked it. Either it named something they can't decode (rewrite in plainer nouns) or it was yours to answer all along (answer it and move to the next). Treat a third invocation as proof the whole decision list is misordered: throw it out and re-derive from step 3.

Test: the reader should only ever see one open question, and never one made irrelevant by an answer they already gave.
