---
name: bottom-line
author: Ash Coolman
version: 3.1.0
description: Snapshot this session's recent exchanges to ~/.claude/bottom-line-requests, then walk a no-context reader through the pending decisions one at a time, each asked as a plain self-contained prose question adapted to the prior answer. Use when the user invokes /bottom-line or asks to "bottom line this for a low-context human".
argument-hint: "[N exchanges — defaults to 3]"
user-invocable: true
disable-model-invocation: false
---

# Bottom Line

Snapshot the recent exchanges, then drive the pending decisions **one at a time** — ask, wait, adapt, ask the next.

## Steps

1. **Record.** `bash ~/.claude/skills/bottom-line/record.sh "${ARGUMENTS:-3}"` — prints the path of the markdown file it wrote (last N human+assistant text exchanges).
2. **Read** that file.
3. **Extract** the pending decisions, in the order the reader must resolve them. Each gets a recommended pick.
4. **Ask them one by one** (loop below).
5. **Append** the resolved decisions + answers to the same file under a `## Bottom line` heading.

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
- No preamble — no "here's the first decision", no recap of how we got here. Just the recommendation clause + the question.
- If you fall back to `AskUserQuestion`: recommended option first with " (Recommended)"; labels ≤ 6 words; descriptions ≤ 25 words and written in plain language, not filenames.

## Banned — these caused the bloat this skill exists to kill

- Dumping all decisions at once. The whole point of v3 is one at a time.
- Restating what happened. The reader does not care how you got here.
- "What saying yes unblocks", "what I need from you", "here's the thing" — throat-clearing.
- A closing line that repeats decisions already answered.

Test: the reader should only ever see one open question, and never one made irrelevant by an answer they already gave.
