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

A model can learn this:

```text
A is B.
```

But fail this:

```text
B is A.
```

Or more practically:

```text
Forward:
Tell me about [known entity].

Reverse:
Which entity matches [description]?
```

This is the reversal problem.

The original reversal curse paper showed that models trained on facts in one direction, such as “A is B”, often fail to answer the equivalent reverse question, such as “B is A”. The paper also showed this with real-world celebrity facts: models were much better at answering forward questions than reverse questions.

Source: https://arxiv.org/abs/2309.12288

Later work refined the picture. “Rethinking the Reversal Curse of LLMs: a Prescription from Human Knowledge Reversal” argues that reversal failures depend on knowledge clarity, entity correlation, and relationship reasoning. It also shows that training data can reduce the problem when relations are represented more clearly and in both directions.

Source: https://aclanthology.org/2024.emnlp-main.428/

“Delving into the Reversal Curse: How Far Can Large Language Models Generalize?” found that models can often handle reverse relations better when both entities are visible in context, such as in multiple-choice settings. This supports a practical engineering rule: **candidate lists help** because they turn open recall into recognition and checking.

Source: https://arxiv.org/abs/2410.18808

Generated Knowledge Prompting showed that asking a model to generate relevant supporting knowledge before answering can improve commonsense reasoning. The practical lesson is simple: adjacent facts can help the model reach the right answer path.

Source: https://arxiv.org/abs/2110.08387

## Why this matters

Many apparent “reasoning failures” are actually **retrieval-path failures**.

The model may not be failing because it cannot reason.

It may be failing because the prompt gives it a poor route to the answer.

Bad retrieval path:

```text
vague description → exact answer
```

Better retrieval path:

```text
vague description → structured clues → candidates → checks → answer
```

Best retrieval path when accuracy matters:

```text
structured clues → external/local retrieval → candidates → evidence → answer
```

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

Forward retrieval:

```text
entity → attribute
```

Examples:

```text
What is React used for?
What is Vite?
Who is Ada Lovelace?
What does this package do?
What is this repo?
```

Reverse retrieval:

```text
attribute → entity
```

Examples:

```text
Which package causes this error?
Who wrote this unnamed paper?
Which setting controls this behaviour?
What tool has this feature?
Which person matches this description?
Which file owns this UI?
```

Reverse retrieval is usually more fragile.

## Recognition is easier than open recall

Candidate lists change the task.

Without candidates:

```text
Recall the exact answer from memory.
```

With candidates:

```text
Compare visible options against constraints.
```

That is usually easier and safer.

Bad:

```text
Which dependency is causing this?
```

Better:

```text
Candidate causes:
- React version mismatch
- duplicate React copies
- JSX runtime externalized incorrectly
- Vite plugin mismatch
- linked package bundling React

Check each against the exact error and package tree.
```

Candidate lists are useful when the answer is one of a known set:

```text
- one package in a dependency tree
- one file in a repo
- one setting in a config
- one person in a group
- one paper in a research area
- one tool in an ecosystem
- one issue in a tracker
```

## Named entities are retrieval handles

Exact names make recall easier.

Use:

```text
- package names
- function names
- filenames
- class names
- method names
- error strings
- API names
- version numbers
- issue IDs
- commit hashes
- paper titles
- author names
- project names
- dates
```

Better:

```text
In React 19.2.6 with Vite, what causes “ReactCurrentDispatcher undefined”?
```

Worse:

```text
What causes that React error?
```

Better:

```text
What does `@vitejs/plugin-react` do during JSX transform?
```

Worse:

```text
What does the Vite thing do?
```

Exact strings beat vague descriptions.

## Adjacent clues help

Adjacent clues give the model more paths into the answer.

Bad:

```text
What is that paper about reverse facts?
```

Better:

```text
Find the paper about LLMs failing to infer “B is A” after training on “A is B”.

Related terms:
- reversal curse
- inverse relation
- entity relation
- factual recall
- bidirectional generalization
```

Even better:

```text
Generate likely paper titles and authors first.
Then check which one matches the clue.
```

Adjacent clues can include:

```text
- aliases
- related people
- related packages
- neighbouring concepts
- publication venue
- exact error text
- version numbers
- file paths
- APIs
- dates
- examples
- non-examples
- known alternatives
```

## Identification tasks need a different prompt shape

Bad shape:

```text
What is the thing that matches this vague description?
```

Better shape:

```text
Use the description to generate candidates.
Check each candidate.
Answer only after checking.
```

Best shape when accuracy matters:

```text
Use retrieval/search/local inspection.
Find candidate entities.
Extract evidence.
Check every candidate against every clue.
Return the best-supported answer.
Say when evidence is weak.
```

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

### DO: use exact names

Bad:

```text
Why does the app fail after the React update?
```

Good:

```text
After upgrading to React 19.2.6 and react-dom 19.2.6, Vite throws “ReactCurrentDispatcher undefined”. What are the likely causes?
```

### DO: include the relation

Bad:

```text
Who is connected to this?
```

Good:

```text
Find the composer of this song.

Relation:
composer_of(song) → person
```

### DO: generate candidates first

Bad:

```text
Which file controls this?
```

Good:

```text
Generate candidate files from route names, component names, visible UI text, and state/action names. Then inspect them.
```

### DO: check candidates against constraints

Bad:

```text
Tell me the answer.
```

Good:

```text
For each candidate, check:
- does it match clue 1?
- does it match clue 2?
- does it match clue 3?
- what evidence supports it?
- what evidence contradicts it?
```

### DO: use retrieval for weak or reverse lookups

Use retrieval when the prompt contains:

```text
- “the thing that…”
- “the person who…”
- “the package that…”
- “the paper about…”
- “the repo where…”
- “the setting that controls…”
- “the bug where…”
- “the tool that…”
- “the file that…”
```

These usually signal reverse lookup.

### DON’T: rely on memory for obscure exact facts

Bad:

```text
What was the exact issue number for that Vite bug?
```

Better:

```text
Search the Vite issue tracker for the exact error and version range.
```

### DON’T: ask vague description → answer

Bad:

```text
What’s the library that does the config thing?
```

Better:

```text
Known clues:
- ecosystem:
- config filename:
- API shape:
- error message:
- likely packages:

Generate candidates and check them.
```

### DON’T: treat confidence as evidence

Bad:

```text
The model sounds sure, so accept it.
```

Good:

```text
Require a candidate check, source check, local code reference, or executable verification.
```

### DON’T: let the model edit code from a weak guess

Bad:

```text
This is probably caused by X. I changed five files.
```

Good:

```text
Candidate causes:
1. X
2. Y
3. Z

Evidence supports X because:
- [local file]
- [version]
- [exact error]
- [verification command]

Minimal change:
- [one focused edit]

Verification:
- [test/command result]
```

## When to trust memory less

Trust model memory less when the task needs:

```text
- reverse lookup
- obscure facts
- exact names
- current information
- version-specific behaviour
- legal/regulatory details
- security claims
- dependency compatibility
- package release status
- API behaviour
- historical attribution
- “which one matches these clues?”
```

Use sources or local inspection instead.

## When memory is usually fine

Memory is usually acceptable for:

```text
- broad concepts
- common definitions
- stable programming ideas
- general design tradeoffs
- explaining known patterns
- generating candidate approaches
- rewriting text
- producing checklists
```

Even then, exact claims should be checked if they matter.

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

Bad:

```text
What package causes this?
```

Good:

```text
Given this error, package.json, lockfile, and Vite config:

1. Generate likely package-level causes.
2. Check installed versions.
3. Check whether duplicate React copies exist.
4. Check whether linked packages bundle React.
5. Return the most likely cause with evidence.
```

### Example 2: paper identification

Bad:

```text
What is the paper about LLMs not reversing facts?
```

Good:

```text
Identify the paper matching these clues:
- LLMs trained on “A is B” fail on “B is A”
- term: reversal curse
- likely about factual recall and inverse relations

Generate candidate papers, then check title/authors/abstract.
```

### Example 3: repo ownership

Bad:

```text
Where is the auth modal controlled?
```

Good:

```text
Find the code controlling the auth modal.

Clues:
- visible modal text:
- route where it appears:
- auth event names:
- localStorage keys:
- known auth components:

Search exact strings first, then candidate component names.
```

### Example 4: previous decision recovery

Bad:

```text
Why did we choose this?
```

Good:

```text
Find prior decision records or notes about this choice.

Clues:
- project:
- decision topic:
- alternatives:
- approximate date:
- terms likely used:

Search candidates, then summarize only supported reasons.
```

### Example 5: API behaviour

Bad:

```text
How does this API work?
```

Good:

```text
For this exact API and version:
- find the official docs
- identify the relevant method
- check parameters and defaults
- check changed behaviour in the current version
- answer with the smallest correct example
```

## Red flags in prompts

These phrases usually mean the prompt needs restructuring:

```text
- “that thing”
- “the one where”
- “the tool that”
- “the person who”
- “the package with”
- “the setting for”
- “the paper about”
- “the repo that”
- “something like”
- “I think it was called”
- “the bug where”
- “the file that handles”
```

Rewrite into:

```text
- exact clues
- candidate list
- relation
- constraints
- evidence check
```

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

### 1. Memory is directional

```text
A → B does not guarantee B → A.
```

Forward facts and reverse lookups are not equally easy.

### 2. Names are retrieval handles

Use exact names whenever possible.

```text
ReactCurrentDispatcher
@vitejs/plugin-react
vite.config.ts
BroadcastChannel("auth-events")
release-please-action
```

Exact strings beat vague descriptions.

### 3. Recognition is easier than recall

Candidate lists improve reliability because the model can compare visible options instead of generating the answer from nothing.

### 4. Adjacent facts help

Aliases, neighbouring concepts, examples, dates, file paths, and related entities can unlock the right answer path.

### 5. Reverse lookup needs checking

Any task shaped like this is risky:

```text
description → exact entity
```

Handle it as:

```text
description → candidates → checks → answer
```

### 6. Use memory for candidates, not final authority

Memory is useful for generating possibilities.

Evidence should decide.

### 7. Current and exact facts need sources

For versions, APIs, release dates, bug status, security claims, prices, laws, and current docs, use sources.

### 8. Local code beats generic memory

For repo-specific questions, inspect the repo.

Do not infer architecture from common patterns when the actual files are available.

### 9. Verification beats explanation

A plausible explanation is not enough.

Prefer:

```text
command passes
test passes
source confirms
file reference confirms
docs confirm
```

### 10. Uncertainty is a valid result

If candidates do not satisfy the clues, the correct answer may be:

```text
I found plausible candidates, but none are supported enough to answer.
```

## Summary

```text
Do not ask the model to remember harder.

Give it a better retrieval path.

Use exact clues.
Generate candidates.
Check candidates.
Use sources when facts are obscure, current, exact, or high-impact.
```
