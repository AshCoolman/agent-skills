---
name: bottom-line
author: Ash Coolman
version: 3.0.0
description: Snapshot the last 3 exchanges to ~/.claude/bottom-line-requests, then walk a no-context reader through the pending decisions one at a time, adapting each question to the prior answer. Use when the user invokes /bottom-line or asks to "bottom line this for a low-context human".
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

- Ask it with the **`AskUserQuestion` tool** — ONE question per call, so the turn genuinely blocks on the reader.
- Put your recommended option **first** and append " (Recommended)" to its label.
- **Wait for the answer. Read it.** Then decide the next question:
  - The answer may resolve, reorder, or delete a later decision — drop or rewrite it before asking.
  - The answer may spawn a new decision — insert it next.
  - If the answer fully unblocks the work, **stop asking** and act. Do not ask remaining questions out of habit.

One decision in flight at a time. Never batch. Never pre-ask a question whose relevance depends on an answer you don't have yet.

## Budget — per question, hard caps

- Question text ≤ 20 words. Option labels ≤ 6 words. Option descriptions ≤ 25 words.
- No rationale for a pick unless it changes the answer.
- No preamble before the tool call — no "here's the first decision". Just ask.

## Banned — these caused the bloat this skill exists to kill

- Dumping all decisions at once. The whole point of v3 is one at a time.
- Restating what happened. The reader does not care how you got here.
- "What saying yes unblocks", "what I need from you", "here's the thing" — throat-clearing.
- A closing line that repeats decisions already answered.

Test: the reader should only ever see one open question, and never one made irrelevant by an answer they already gave.
