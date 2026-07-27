---
name: writing-style-pull-request
author: Ash Coolman
version: 1.0.0
description: How to write a GitHub PR description so it reads like a human wrote it — outcome-first, scannable, honest. Use whenever drafting or editing a PR body. Pairs with the git-workflow skill (mechanics: gh, labels, branch) — this owns the prose. Also encodes the hard rule: never overwrite a human-edited PR body.
---

# Skill: writing-style-pull-request

The prose half of a PR (mechanics live in git-workflow). A reviewer asks one thing: what changed and why care. Answer in the first three lines or the body failed.

## Hard rule: never overwrite a human-edited PR body

Before any `gh pr edit --body`/`--body-file`, check for a human edit:

```sh
gh api graphql -f query='{repository(owner:"O",name:"R"){pullRequest(number:N){
  userContentEdits(first:5){nodes{editedAt editor{login}}}}}}'
```

If the latest edit is a human, do NOT regenerate; append under their text or ask. Regenerating reverses their tightening. Recovery if clobbered: every prior version is retained in `userContentEdits`.

## Two real overwrites

- k8s #2846: AI buried the outcome under `### Goal`; human led with `# TL;DR`, collapsed the 30-line mermaid, killed the em-dashes.
- d3 #8: a 248-word draft for a file move became 129 words that say what it is, round the numbers, and let the code speak.

## Rules

**MAIN RULE — don't overwhelm the engineer.** Overrides the rest: would a reviewer feel this PR is bigger, denser, or scarier than it is? Cut until they don't. Word-level test: a word either states a fact the reviewer acts on, or it goes — words that display effort, steer the reader, or restate a label are the recurring failure.

1. **Lead with the outcome, not the goal.** The visible result as `# TL;DR`, not "Goal → Work Completed → Testing".
2. **WHY is one line.** The linked issue holds the backstory.
3. **Collapse anything big or optional** into `<details>`: diagrams, logs, long file lists. No 30-line mermaid inline.
4. **Cut precision theater.** Round numbers (2.5k, not 2,571); skip exact implementation wording.
5. **No em-dashes in sentences, no LinkedIn cadence.** No `Not X, Y`, no closing aphorisms. Exception: `term — gloss` in a reference list.
6. **No parallel-fragment chant.** A colon or dash followed by same-shaped fragments run together for rhythm reads as a slogan, not information. Rewrite as one plain sentence, or a real list if each fragment carries a fact.
7. **One primary point.** Say the one thing the reviewer must know, then stop. Drop caveats and tangents.
8. **Plain language, capabilities not process.** What the code does, not git mechanics, spec numbers, or internal flags. A promotion/relocation PR is reviewed as fresh code: cut the relocation story entirely (stacked delete-half, rename avoidance, "pure-additions diff", `git mv`, lockfile rewrite), including from `<details>`. Name the package and what it does; do not inventory sibling files (lab packages, specs) the diff already shows.
9. **Testing is what you ran, no enumeration.** "auto tests" / "build + test green" unless the reviewer must run it.
10. **No defensive justification, no selling.** Don't pre-argue ("not padding") or rate the work (clean, robust, seamless).
11. **Delete sections that don't earn their place.** An empty-feeling section is a cut, not a writing prompt. A file/line breakdown is for an enormous diff only.
12. **Keep the AI-review header**: `📣 **AI-generated: Requires line-by-line review**`. Never the `🤖`/`Co-Authored-By` footer.
13. **Annotate the commit list; never add prose re-narrating it.** Headings get no preamble. Annotation grammar: `[label](link)` plus at most one parenthesised fact of ≤6 words. The fact must be something the label does not imply — never a restatement, never meta-commentary about the rest of the PR, never an instruction to the reader.
14. **A reference answers "what is this?" by itself.** Any link, label, or abbreviation tells the reader what it points to and what they get from it, from this message alone. A reviewer replying "what does this show? I don't understand" means it failed. (Inline link comments: see the section below.)
15. **Simplest term, always.** A technical term needs a massive advantage over the everyday one; default to the everyday one ("walk out from the parent", not "walk outward from the start URI"). Everyday verbs ("draws", "updates", "returns"), never "derives" / "binds" / "assembles". No coined metaphors ("pluggable", "seam"). No abstraction labels where the plain fact fits ("runtime-agnostic", "ambient access", "entry purity" were all one fact: I/O is injected, no frameworks). Drop words true of the whole PR ("shipped"). A list bullet names the thing, not its verb: `- bezier paths`, never `- derives the bezier paths`.
16. **Full stops, not "; " chains or noun pile-ups.** More than one semicolon per section is a tell. A clause stacking nouns without conjunctions ("the X / Y / Z family plus the A and B types, all re-exported") becomes a plain sentence or a real list.
17. **Few, short, plain headings.** "Commits", never "Review commit-by-commit". Sub-groups inside a section are plain-text lines ("Two subsystems"), never `###` or bold. No definite-article drama ("The four subsystems", "The contract").
18. **Order sections by reviewer value:** commit list, then the best orientation aid (demos, walkthrough), then the package description.
19. **One point appears once.** Bullets that restate one fact under different labels merge into one sentence. Test each bullet: does it tell the reviewer anything the others don't?
20. **Lead with what it buys, hint the how.** `Pure so runs everywhere (browser/node/tests) - see tests/entry-purity.test.ts for details`, never `All browser/node/test I/O is injected and no framework is imported`. A linked test or file is the explanation; don't restate it inline.
21. **Vertical lists.** Three or more items never ride inside one sentence or parenthesis: one per line, sub-bullets over packed prose.
22. **Family words for structure.** `Parent entity-core-lib`, `Siblings: react, react-dom`, `merge after its parents`. Never diagram positions ("layer over/above/between", "top of the closure", "DOWN dependencies") or npm-speak ("peers") - a reader without the layer diagram must still get it.
23. **Asides are the author's.** A note on design history ("lots of agonising over how to split providers") is welcome when the author adds it; never fabricate one.

## Real catches (bad → good, all shipped then corrected)

- `Prettier formatting (formatting only, no behaviour change)` → `Prettier formatting`
- `(the only behaviour change: a catch no longer swallows render errors as cache errors; review closely)` → `(a catch no longer swallows render errors)`
- `Package: tscNoEmit, lint, vitest 16/16` + five consumers each with test counts → `typecheck, lint, and tests pass` / `All five in-repo consumers green`
- `threaded in with expand/collapse callbacks` → `Inputs: …, expand/collapse callbacks, …`
- A `### How to review` heading with a diff meta-sentence → bare `### Commits`
- A "Beyond the move" prose section re-narrating the commit list → deleted; its one fact moved into a commit annotation
- `pluggable behind a LayoutEngine seam, with a hierarchy engine shipped` → `node positions, via a LayoutEngine interface (one hierarchy engine included)`
- `derives the bezier paths, self-loops, and label placement` → `bezier paths, self-loops, label placement`
- `### The four subsystems` heading → plain line `Four subsystems`
- Demo + walkthrough links at the bottom of the body → moved directly under the commit list
- `Walk outward from the start URI` → `Walk out from the parent`
- Three bullets, `Runtime-agnostic…` / `No ambient access…` / `Entry purity…` → one line: `All browser/node/test I/O is injected and no framework is imported - see tests/entry-purity.test.ts`
- `is the assembled entry, returning {…}` → `returns {…}`
- `Core layer directly above entity-core-lib` / `React layer over X and Y` → `Parent entity-core-lib`
- `All five in-repo consumers green against the rebuilt package` → `consumer packages pass`
- `data (a GraphWheelData from @telicent-io/visualisations), expand/collapse callbacks, and a TimeRangeMap` → `data` with one sub-bullet per item
- `Each context is one file: a Provider and a use* hook that throws outside its provider` → deleted (true, but the reviewer does nothing with it)

## Linking a line to a doc or demo

An inline comment that hangs a link off a diff line says what is behind the link, not what is on the line. Labels, not sentences (no full stops). Calibration (d3 walkthrough links, 2026-06):

- **Answer "what will I see if I click?"** Spend the words on the link's payload, not on re-labelling the line the reader is already on. `this flush` fails (it names the visible line, says nothing about the target); `how a mid-drag update replays after you let go` passes.
- **Be presumptive only when the referent is on the line.** Refer to visible code presumptively (`what this gate prevents`). `these three position maps` presumes a count the reader cannot see on a one-ref line → `what the three position maps are`.
- **Don't force "why".** Use it only when the target has one clean answer (`what this gate prevents`, `how a drag keeps the grab point under the cursor`). For general or overview targets, a plain pointer: `renderer overview`, `more on X`, `info on X`. A forced "why" with no clean answer reads worse than a plain noun.
- **Drop the medium noun.** `the walkthrough on the layout contract` → `the layout contract`.

| Rejected | Why it fails | Shipped |
|----------|--------------|---------|
| `this flush` | reader cannot tell what the link shows | `how a mid-drag update replays after you let go` |
| `run it while dragging + resizing` | "run what? see what?" | `layout + offset adding up as you drag + resize` |
| `Here is the walkthrough on these three position maps` | medium noun; "these three" not visible on the line | `what the three position maps are + how pin offsets work` |
| `why there are three maps + why pins are stored as offsets` | double "why" forced onto overview content | `the three position maps + pin offsets` |

## Shape (default)

```
📣 **AI-generated: Requires line-by-line review**

# TL;DR
<the result in 1–3 lines: new behaviour / string / default>
WHY? <one line>

### What changed
- <observable change, not internal restate>

<details><summary>Diagram / logs / detail (optional)</summary>…</details>

### Testing
- <what was actually run + result>
```

Avoid extra sub-headings under these unless truly needed; siblings can help.