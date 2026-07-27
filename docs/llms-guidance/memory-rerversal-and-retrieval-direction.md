# Memory, reversal, and retrieval direction

## Question

```text
How does the model recover things it “knows”?
```

## Core principle

LLMs do not recover facts like a database.

They recover facts through **prompt-shaped paths**.

```text
clue in prompt → activated associations → likely continuation → answer
```

So the question is not only:

```text
Has the model seen this fact?
```

The better question is:

```text
Does this prompt give the model a usable path to recover the fact?
```

A model may have seen the fact and still fail if the prompt asks for it from the wrong direction.

## The reversal problem

Models can fail at reverse directions they have seen.

| Task | Difficulty |
|------|-----------|
| Learn “A is B” | Easy |
| Answer “B is A?” | Often fails |
| Forward: “Tell me about [entity]” | Easier |
| Reverse: “Which entity matches [description]?” | Harder |

**Key research:**

- **Reversal curse** (arXiv:2309.12288): Models trained on “A is B” often fail “B is A”. Forward questions easier than reverse.
- **Knowledge Reversal** (aclanthology.org/2024.emnlp-main.428): Failures depend on clarity, entity correlation, relationship reasoning. Training both directions reduces failures.
- **Generalization** (arXiv:2410.18808): Models handle reverse relations better when both entities visible (multiple-choice). **Rule: candidate lists help** — turn recall into recognition.
- **Generated Knowledge Prompting** (arXiv:2110.08387): Generating relevant knowledge before answering improves reasoning. **Adjacent facts unlock answer paths**.

## Why this matters

Most “reasoning failures” are **retrieval-path failures**, not reasoning failures.

| Retrieval Path | When |
|---|---|
| vague → answer | Poor; usually fails |
| vague → clues → candidates → checks → answer | Better |
| clues → retrieval → candidates → evidence → answer | Best (accuracy critical) |

## Useful mental model

Think of model memory as closer to this:

```text
partial clue → activated associations → likely answer
```

Not this:

```text
query → exact database row → exact answer
```

That means small changes in prompt direction can matter a lot.

Example:

```text
Easier:
Tell me about Zubin Sedghi.

Harder:
Which member of Tally Hall became a doctor?
```

The first prompt starts from a strong named entity.

The second prompt asks the model to search backward from an attribute to an entity.

The model may have seen the fact, but the reverse lookup is weaker.

## Forward retrieval vs reverse retrieval

| Direction | Form | Examples |
|-----------|------|----------|
| **Forward** | entity → attribute | "What is React?", "Who is Ada Lovelace?", "What does this package do?" |
| **Reverse** | attribute → entity | "Which package causes this error?", "Who wrote this paper?", "Which setting controls this?" |

**Reverse retrieval is fragile — use retrieval or candidates to fix it.**

## Recognition is easier than open recall

Without candidates: recall exact answer. With candidates: compare visible options.

| Bad | Better |
|-----|--------|
| Which dependency is causing this? | Candidate causes: React version mismatch, duplicate React copies, JSX runtime externalized, Vite plugin mismatch, linked package bundling React. Check each against error + package tree. |

**Use candidates when the answer is one of a known set:**
- one package in a dependency tree
- one file in a repo
- one setting in a config
- one person in a group / paper in a research area / tool in an ecosystem / issue in a tracker

## Named entities are retrieval handles

Exact names make recall easier. Use: package names, function names, filenames, error strings, API names, version numbers, issue IDs, commit hashes, paper titles, dates.

| Vague | Exact |
|-------|-------|
| What causes that React error? | In React 19.2.6 with Vite, what causes “ReactCurrentDispatcher undefined”? |
| What does the Vite thing do? | What does `@vitejs/plugin-react` do during JSX transform? |

**Exact strings beat vague descriptions.**

## Adjacent clues help

Adjacent clues unlock more answer paths.

| Bad | Better |
|-----|--------|
| What is that paper about reverse facts? | Find the paper about LLMs failing to infer “B is A” after training on “A is B”. Terms: reversal curse, inverse relation, entity relation, factual recall, bidirectional generalization. |

**Even better:** Generate likely titles/authors, then check which matches.

**Include:** aliases, related people/packages, neighbouring concepts, publication venue, error text, version numbers, file paths, APIs, dates, examples, non-examples, alternatives.

## Identification tasks need a different prompt shape

| Bad | Better | Best (accuracy critical) |
|-----|--------|--------------------------|
| What is the thing that matches this vague description? | Generate candidates. Check each. Answer only after checking. | Use retrieval. Find candidates. Extract evidence. Check every candidate against every clue. Return best-supported. Say when weak. |

## General prompt pattern

```text
Task:
Identify the correct [entity type].

Known clues:
- [clue 1]
- [clue 2]
- [clue 3]

Process:
1. Generate plausible candidates.
2. Check each candidate against every clue.
3. Reject candidates that fail hard constraints.
4. Prefer evidence over memory.
5. Return the best-supported answer.
6. If no answer is strongly supported, say so.
```

## Source-grounded pattern

```text
Task:
Identify the correct entity.

Use sources. Do not rely only on memory.

Steps:
1. Search for candidate entities.
2. Extract evidence for each candidate.
3. Compare candidates against the clues.
4. Reject unsupported candidates.
5. Return the answer only if the evidence is sufficient.
6. Include uncertainty if the evidence is incomplete or conflicting.
```

## Local-code pattern

```text
Task:
Identify the likely cause of this bug.

Context:
- framework:
- version:
- package manager:
- runtime:
- exact error:
- recent changes:
- relevant files:

Process:
1. Generate candidate causes.
2. Rank candidates by fit to the exact error.
3. Check local files, docs, changelogs, issues, or source code.
4. Propose the smallest verification command.
5. Do not edit code until the cause is verified.
6. Apply the smallest change that addresses the verified cause.
```

## Repo-navigation pattern

```text
Task:
Find where this behaviour is implemented.

Known clues:
- user-visible behaviour:
- route/screen/component:
- text shown in UI:
- event/action name:
- API endpoint:
- store/state key:
- likely package/app:

Process:
1. Search exact strings first.
2. Search likely names second.
3. Generate candidate files.
4. Inspect call paths.
5. Identify the owning file.
6. Do not modify unrelated files.
```

## Bug diagnosis pattern

```text
Task:
Diagnose the failure.

Inputs:
- exact command:
- exact error:
- environment:
- versions:
- recent changes:

Process:
1. Preserve the exact error string.
2. Identify candidate causes.
3. Check each candidate against evidence.
4. Run one minimal verification.
5. Stop if evidence contradicts the theory.
6. Only then propose or apply a fix.
```

## Previous-decision recovery pattern

```text
Task:
Recover why this decision was made.

Known clues:
- project:
- decision topic:
- alternatives considered:
- approximate date:
- likely terms:
- likely files:

Process:
1. Search for decision records, notes, tickets, commits, or docs.
2. Generate candidate decisions.
3. Check each candidate against the current question.
4. Summarize only supported reasons.
5. Separate evidence from inference.
```

## DO / DON’T

| DO | DON’T |
|----|----|
| Use exact names. “After upgrading to React 19.2.6, Vite throws ‘ReactCurrentDispatcher undefined’. Likely causes?” | Vague names. “Why does the app fail after React update?” |
| Include the relation. “Find the composer of this song. Relation: composer_of(song) → person” | Vague connections. “Who is connected to this?” |
| Generate candidates first. “Generate candidate files from route/component/UI text/state names. Then inspect them.” | Ask directly. “Which file controls this?” |
| Check candidates against constraints. For each: does it match clue 1/2/3? What evidence supports/contradicts it? | Skip checking. “Tell me the answer.” |
| Use retrieval for “the thing that…”, “the person who…”, “the package that…”, “the paper about…”, “the file that…” (reverse lookup signals) | Rely on memory for obscure exact facts. “What was the exact issue number?” → Search instead. |
| Require verification: candidate check, source check, local code, or executable test. | Treat confidence as evidence. “Model sounds sure, so accept it.” |
| Verify before editing. Candidate causes, evidence per cause, minimal change, test result. | Edit from weak guess. “Probably X. Changed five files.” |
| Avoid vague descriptions. Use ecosystem, config filename, API shape, error message, likely packages. Generate + check. | Ask vague → answer. “What’s the library that does the config thing?” |

## When to trust memory less vs. fine

| Trust Less (use sources/local inspection) | Usually Fine (verify exact claims if critical) |
|--|--|
| Reverse lookup, obscure facts, exact names, current info, version-specific behaviour, legal/regulatory, security claims, dependency compatibility, package status, API behaviour, historical attribution, “which one matches?” | Broad concepts, definitions, stable programming ideas, design tradeoffs, known patterns, candidate generation, rewriting text, checklists |

## Agentic development rule

```text
Use memory to generate candidates.
Use evidence to choose between them.
```

Good agent flow:

```text
1. Understand the task.
2. Extract exact clues.
3. Generate likely candidates.
4. Inspect local files or external sources.
5. Compare candidates.
6. Make the smallest justified change.
7. Verify the result.
```

Bad agent flow:

```text
1. Guess the answer.
2. Edit code immediately.
3. Explain the guess confidently.
4. Skip verification.
```

## Practical examples

### Example 1: package identification

| Bad | Good |
|-----|------|
| What package causes this? | Given error, package.json, lockfile, Vite config: (1) Generate likely causes. (2) Check installed versions. (3) Check duplicate React copies. (4) Check linked packages bundle React. (5) Return most likely with evidence. |

### Example 2: paper identification

| Bad | Good |
|-----|------|
| What is the paper about LLMs not reversing facts? | Identify paper matching: LLMs trained on “A is B” fail “B is A”; term: reversal curse; about factual recall and inverse relations. Generate candidates, check title/authors/abstract. |

### Example 3: repo ownership

| Bad | Good |
|-----|------|
| Where is the auth modal controlled? | Find auth modal code. Clues: visible text, route, auth event names, localStorage keys, known components. Search exact strings first, then candidate components. |

### Example 4: previous decision recovery

| Bad | Good |
|-----|------|
| Why did we choose this? | Find decision records/notes. Clues: project, topic, alternatives, date, likely terms. Search candidates, summarize only supported reasons. |

### Example 5: API behaviour

| Bad | Good |
|-----|------|
| How does this API work? | For exact API + version: find docs, identify method, check parameters/defaults, check changed behaviour in current version, answer with smallest correct example. |

## Red flags in prompts

**Phrases needing restructuring:** “that thing”, “the one where”, “the tool that”, “the person who”, “the package with”, “the setting for”, “the paper about”, “the repo that”, “something like”, “I think it was called”, “the bug where”, “the file that handles”.

**Rewrite to:** exact clues, candidate list, relation, constraints, evidence check.

## Better prompt skeleton for weak memory tasks

```text
I am trying to identify [unknown entity].

Known clues:
- [clue]
- [clue]
- [clue]

Do not jump straight to an answer.

First:
- list plausible candidates
- state why each candidate might match
- check each candidate against the clues
- reject weak matches

Then:
- give the best-supported answer
- say what evidence would confirm it
- say if confidence is low
```

## Better prompt skeleton for source-backed tasks

```text
I am trying to identify [unknown entity].

Use retrieval/search/local inspection.

Known clues:
- [clue]
- [clue]
- [clue]

Process:
1. Find candidate entities.
2. Gather evidence for each.
3. Compare candidates against clues.
4. Reject unsupported candidates.
5. Return the answer with citations/file references/commands used.
6. If evidence is insufficient, say so.
```

## Better prompt skeleton for agents editing code

```text
Goal:
Fix [problem].

Inputs:
- exact error:
- command:
- environment:
- versions:
- relevant files:

Rules:
- Do not edit code first.
- Generate candidate causes.
- Verify the top candidate with the smallest command or inspection.
- Make the smallest change.
- Re-run the failing check.
- Report what changed and why.
```

## Evergreen principles

1. **Memory is directional.** A → B ≠ B → A. Forward facts easier than reverse lookups.
2. **Names are retrieval handles.** Use exact: `ReactCurrentDispatcher`, `@vitejs/plugin-react`, `vite.config.ts`, `BroadcastChannel("auth-events")`, `release-please-action`. Exact strings beat vague descriptions.
3. **Recognition beats recall.** Candidate lists let models compare visible options instead of generating from nothing.
4. **Adjacent facts help.** Aliases, neighbouring concepts, examples, dates, file paths, related entities unlock answer paths.
5. **Reverse lookup needs checking.** Risky: `description → entity`. Better: `description → candidates → checks → answer`.
6. **Memory → candidates; evidence → decision.** Generate possibilities with memory, decide with evidence.
7. **Current/exact facts need sources.** For versions, APIs, release dates, bug status, security, laws, current docs — use sources.
8. **Local code beats generic memory.** Inspect the repo for repo-specific questions; don't infer from patterns when files exist.
9. **Verification beats explanation.** Require: command passes, test passes, source/file/docs confirm. Plausible ≠ true.
10. **Uncertainty is valid.** "I found plausible candidates, but none are supported enough" is a correct answer.

## Summary

Don't ask the model to remember harder. Give it a better retrieval path.

- Use exact clues
- Generate candidates
- Check candidates
- Use sources for obscure, current, exact, or high-impact facts
