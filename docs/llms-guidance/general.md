# Evidence-based prompting for beginners

## Core idea

**A prompt should help the model:**

1. find the right information
2. use enough effort
3. check its answer

LLMs are not perfect databases. They can know a fact but fail to recover it from a vague description.

Example:

- “Who are Tally Hall?” is easy for many models.
- “What was that weird band from Michigan from the 2000s that wore coloured ties?” can fail.

This relates to the **reversal curse**.

Source: “The Reversal Curse: LLMs trained on ‘A is B’ fail to learn ‘B is A’”  
https://arxiv.org/abs/2309.12288

Plain version:

> If a model has learned “Tally Hall are a Michigan band known for coloured ties”, that does not guarantee it can answer “Which Michigan band wore coloured ties?”

The direction of the question matters.

---

## 1. Give structured clues

Weak prompt:

```text
What was that weird band from Michigan from the 2000s that wore coloured ties?
```

Better prompt:

```text
I am trying to identify a band.

Known clues:
- from Michigan, possibly Ann Arbor
- active in the 2000s
- quirky indie/pop/rock style
- known for each member wearing a different coloured tie

List likely candidates, compare each one against the clues, then give the best answer.
```

Why this helps:

The weak prompt asks the model to jump from a vague description to a name.

The better prompt asks it to:

1. generate candidates
2. compare candidates with the clues
3. choose the best match

---

## 2. Turn recall into recognition

Recall is harder than recognition.

Hard:

```text
Name every US president.
```

Easier:

```text
Was Abraham Lincoln a US president?
Was James Monroe a US president?
Was Benjamin Franklin a US president?
```

LLMs can show a similar pattern.

Weak prompt:

```text
What tool am I thinking of?
```

Better prompt:

```text
Generate 10 likely tools that match this description.
Then rule them in or out against each clue.
Keep near misses visible.
```

If you already have candidates:

```text
Could it be Tool A, Tool B, Tool C, or something else?
Compare each option against the clues and choose the best answer.
```

Related source:  
https://arxiv.org/abs/2410.18808

---

## 3. Repeat the important constraint

There is research suggesting that repeating prompts can improve some non-reasoning models.

Source: “Prompt Repetition Improves Non-Reasoning LLMs”  
https://arxiv.org/abs/2512.14982

Do not paste the whole prompt twice as a ritual.

Repeat the important constraint instead.

Example:

```text
Task: identify the band from the clues.

Important: the answer must satisfy all clues, not just one.

Clues:
1. Michigan / Ann Arbor
2. 2000s
3. band
4. known for coloured ties

Before answering, check the final answer against every clue.
```

This reduces answers that match only one clue.

---

## 4. Ask for candidates before the final answer

Weak prompt:

```text
What is the answer?
```

Better prompt:

```text
Give 5 possible answers.
For each one, list which clues it matches and which clues it does not match.
Then choose the best answer.
```

Use this when:

- the question is vague
- the answer is obscure
- several answers could seem plausible
- the model may latch onto one clue too early

---

## 5. Use step-by-step prompts for reasoning, not for everything

“Think step by step” can help on reasoning tasks.

Source: “Large Language Models are Zero-Shot Reasoners”  
https://arxiv.org/abs/2205.11916

Use it for:

- maths
- logic
- planning
- debugging
- comparing options
- multi-step tasks

Do not use it for:

- simple facts
- current facts
- exact API details
- obscure trivia
- version-specific coding questions

Weak use:

```text
Think step by step. What is the capital of France?
```

Better use:

```text
Find the bug.

First identify what the code is trying to do.
Then trace the failing path.
Then give the smallest fix.
Then give a command to verify it.
```

---

## 6. Use more than one reasoning path for hard problems

For hard reasoning tasks, one attempt may be wrong.

Self-consistency means asking the model to consider multiple possible solutions and choose the one that survives checking.

Source: “Self-Consistency Improves Chain of Thought Reasoning in Language Models”  
https://arxiv.org/abs/2203.11171

Simple prompt:

```text
Generate 3 possible solutions.
Check each one.
Choose the solution that best satisfies the constraints.
State any remaining uncertainty.
```

For coding:

```text
Generate 3 possible causes.
For each cause, say what evidence would confirm or reject it.
Choose the most likely cause.
Give the smallest fix.
Give the verification command.
```

---

## 7. Do not treat chain-of-thought as proof

A long explanation can still be wrong.

Some research suggests that extra tokens can help models compute, even when the tokens are not meaningful human reasoning.

Source: “Let’s Think Dot by Dot: Hidden Computation in Transformer Language Models”  
https://arxiv.org/abs/2404.15758

Less useful:

```text
Explain your full reasoning in detail.
```

More useful:

```text
Return:
- answer
- evidence
- checks performed
- uncertainty
- how to verify
```

For coding:

```text
Return:
- files changed
- commands run
- PASS/FAIL result
- remaining assumptions
```

---

## 8. Use sources for factual questions

LLMs can be wrong about facts, especially when the facts are:

- current
- obscure
- legal
- medical
- financial
- version-specific
- API-specific
- package-specific

For those cases, use retrieval.

Source: “Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks”  
https://arxiv.org/abs/2005.11401

Source: “ReAct: Synergizing Reasoning and Acting in Language Models”  
https://arxiv.org/abs/2210.03629

Prompt:

```text
Use current primary sources.
Do not rely on memory.
Quote or cite the exact source for each important claim.
Separate facts from inference.
```

For coding:

```text
Use the current official docs for this exact library version.
Do not rely on memory for API names.
Show the source link for any API claim.
```

---

## 9. Give examples when format matters

Models are sensitive to wording and format.

Source: “The State of What Art? A Call for Multi-Prompt LLM Evaluation”  
https://arxiv.org/abs/2401.00595

Source: POSIX prompt sensitivity work  
https://adobe.mdsr.live/research/posix/

Weak prompt:

```text
Be concise and technical.
```

Better prompt:

```text
Use this format:

Root cause: ...
Evidence: ...
Fix: ...
Verify: ...

Now answer the new case in that format.
```

Examples are usually better than adjectives.

---

## 10. For agentic coding, constrain the loop

Weak prompt:

```text
Act as a senior engineer.
```

Better prompt:

```text
Goal:
<one concrete outcome>

Constraints:
- minimal diff
- no unrelated refactors
- use current official docs
- stop on failing verification

Process:
1. Inspect relevant files.
2. State the intended minimal change.
3. Apply the change.
4. Run focused verification.
5. If the same action fails twice, stop and report what was tried.

Output:
- changed files
- commands run
- PASS/FAIL result
- remaining uncertainty
```

This is better because it controls behaviour.

---

## 11. General prompt pattern

```text
Task:
<what you want>

Known facts:
<facts or clues>

Constraints:
<must be true>

Process:
1. Generate candidates.
2. Check candidates against the constraints.
3. Choose the best answer.
4. State uncertainty.
5. Give verification steps or sources.
```

---

## 12. Coding prompt pattern

```text
Task:
<exact change wanted>

Constraints:
- minimal change only
- do not rename, reorder, or refactor unrelated code
- preserve existing style
- use current official docs if API behaviour matters

Before editing:
- inspect the relevant files
- state the exact intended change

After editing:
- return the full updated file
- run the smallest useful verification
- report PASS/FAIL
- report anything not verified
```

---

## 13. Search terms

```text
"reversal curse" "LLMs trained on A is B"
"Rethinking the Reversal Curse of LLMs"
"Delving into the Reversal Curse"
"Prompt Repetition Improves Non-Reasoning LLMs"
"Let's Think Dot by Dot hidden computation transformer language models"
"self-consistency improves chain of thought reasoning"
"large language models are zero-shot reasoners"
"State of What Art multi-prompt LLM evaluation"
"prompt sensitivity index POSIX LLM"
"ReAct synergizing reasoning and acting"
"retrieval augmented generation knowledge intensive NLP"
"generated knowledge prompting commonsense reasoning"
```

---

## 14. Summary

```text
1. Ask from the easiest direction.
2. Give clues as structured facts.
3. Generate candidates before choosing.
4. Compare candidates against constraints.
5. Repeat the important constraint.
6. Use step-by-step only for real reasoning tasks.
7. Do not trust long explanations by themselves.
8. Use sources for factual or current claims.
9. Give examples when format matters.
10. For agents, define the loop and verification.
```
