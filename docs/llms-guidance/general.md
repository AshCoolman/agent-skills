# Evidence-based prompting for beginners

## Core idea

A prompt should help the model:
1. Find the right information
2. Use enough effort
3. Check its answer

LLMs often know a fact but fail to recover it from vague descriptions. This relates to the **reversal curse**: if a model learns "Tally Hall are a Michigan band known for coloured ties", it may fail on "Which Michigan band wore coloured ties?"

Source: "The Reversal Curse: LLMs trained on 'A is B' fail to learn 'B is A'"  
https://arxiv.org/abs/2309.12288

---

## 1. Give structured clues

| Weak | Better |
|------|--------|
| "What was that weird band from Michigan from the 2000s that wore coloured ties?" | Structure the clues: list candidates → compare each against clues → choose best match. |

Structured prompts force intermediate steps (generate, compare, choose) instead of jumping vague description→name.

---

## 2. Turn recall into recognition

Recall is harder than recognition. LLMs show the same pattern.

| Weak | Better |
|------|--------|
| "What tool am I thinking of?" | Generate 10 likely tools. Rule each in/out against clues. Keep near misses visible. |
| (No candidates given) | If you have candidates: "Could it be A, B, C, or something else? Compare each against clues." |

Source: https://arxiv.org/abs/2410.18808

---

## 3. Repeat the important constraint

Research suggests repeating constraints improves some non-reasoning models. Don't paste the whole prompt twice; repeat only the critical constraint.

Example:
```text
Task: identify the band from the clues.
Important: the answer must satisfy ALL clues, not just one.
```

This reduces answers that match only one clue.

Source: "Prompt Repetition Improves Non-Reasoning LLMs"  
https://arxiv.org/abs/2512.14982

---

## 4. Ask for candidates before the final answer

| Weak | Better |
|------|--------|
| "What is the answer?" | Give 5 possible answers. For each, list matching and non-matching clues. Then choose the best. |

Use when: the question is vague, answer is obscure, multiple answers seem plausible, or the model may latch onto one clue early.

---

## 5. Use step-by-step prompts for reasoning, not for everything

"Think step by step" helps on reasoning tasks but hurts on simple queries.

Source: "Large Language Models are Zero-Shot Reasoners"  
https://arxiv.org/abs/2205.11916

| Use step-by-step for | NOT for |
|---|---|
| Maths, logic, planning, debugging, comparing options, multi-step tasks | Simple facts, current facts, exact API details, obscure trivia, version-specific coding |

| Bad: | Good: |
|---|---|
| "Think step by step. What is the capital of France?" | "Find the bug: (1) identify what the code tries to do, (2) trace the failing path, (3) give the smallest fix, (4) give a verification command." |

---

## 6. Use multiple reasoning paths for hard problems

For hard reasoning tasks, ask the model to generate multiple solutions, check each, and pick the survivor.

Source: "Self-Consistency Improves Chain of Thought Reasoning in Language Models"  
https://arxiv.org/abs/2203.11171

Pattern:
```text
Generate 3 possible solutions.
Check each one.
Choose the solution that best satisfies the constraints.
State any remaining uncertainty.
```

For coding:
```text
Generate 3 possible causes.
For each cause, name evidence that would confirm or reject it.
Choose the most likely cause.
Give the smallest fix.
Give the verification command.
```

---

## 7. Do not treat chain-of-thought as proof

Long explanations can still be wrong. Research suggests extra tokens can help models compute, even when tokens are not meaningful human reasoning.

Source: "Let's Think Dot by Dot: Hidden Computation in Transformer Language Models"  
https://arxiv.org/abs/2404.15758

| Less useful | More useful |
|---|---|
| "Explain your full reasoning in detail." | Return: answer, evidence, checks performed, uncertainty, how to verify. |
| (For coding) Any lengthy explanation | Return: files changed, commands run, PASS/FAIL result, remaining assumptions. |

---

## 8. Use sources for factual questions

LLMs are unreliable on: current, obscure, legal, medical, financial, version-specific, API-specific, or package-specific facts. Use retrieval.

Source: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks"  
https://arxiv.org/abs/2005.11401

Source: "ReAct: Synergizing Reasoning and Acting in Language Models"  
https://arxiv.org/abs/2210.03629

| For factual claims | For coding |
|---|---|
| Use primary sources. Quote or cite the exact source. Separate facts from inference. | Use current official docs for the exact library version. Quote source links for API claims. Do not rely on memory. |

---

## 9. Give examples when format matters

Models are sensitive to wording and format. Examples work better than adjectives.

Source: "The State of What Art? A Call for Multi-Prompt LLM Evaluation"  
https://arxiv.org/abs/2401.00595

Source: POSIX prompt sensitivity work  
https://adobe.mdsr.live/research/posix/

| Weak | Better |
|---|---|
| "Be concise and technical." | Show format in an example, then say "Now answer in that format." |

---

## 10. For agentic coding, constrain the loop

| Weak | Better |
|---|---|
| "Act as a senior engineer." | Define: Goal (one concrete outcome), Constraints (minimal diff, no unrelated refactors, current docs, stop on 2nd fail), Process (5 steps: inspect, state intent, apply, verify, report). |

Constraints control behavior; vague roles do not.

---

## 11. General prompt pattern

```text
Task: <what you want>
Known facts: <facts or clues>
Constraints: <must be true>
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
Task: <exact change wanted>

Constraints:
- Minimal change only
- Do not rename, reorder, or refactor unrelated code
- Preserve existing style
- Use current official docs if API behaviour matters

Before editing:
- Inspect relevant files
- State the exact intended change

After editing:
- Return the full updated file
- Run the smallest useful verification
- Report PASS/FAIL
- Report anything not verified
```

---

## 13. Search terms

```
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
```

---

## 14. Summary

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
