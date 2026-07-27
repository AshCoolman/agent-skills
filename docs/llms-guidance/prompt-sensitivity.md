# Practical principles for reducing prompt sensitivity in agentic development

## Bottom line

Prompt robustness is not mainly about finding a perfect wording.

It is about designing agent work so that small wording changes, model changes, or input variations do not quietly change the outcome.

For agentic development, the useful takeaway is:

```text
Do not rely on clever prompts.
Rely on constrained tasks, explicit artifacts, checks, and repeatable workflows.
```

Sources worth keeping:

- The State of What Art? A Call for Multi-Prompt LLM Evaluation  
  https://arxiv.org/abs/2401.00595

- A Large-Scale Comparison of Prompt Robustness Methods for Large Language Models  
  https://aclanthology.org/2025.findings-emnlp.1109/

- POSIX prompt sensitivity work  
  https://adobe.mdsr.live/research/posix/

- How Sensitive Are Large Multimodal Models to Prompts?  
  https://arxiv.org/abs/2509.03986

---

## 1. Replace “good prompt” with “stable task shape”

A stable task shape reduces prompt sensitivity. Define:
- role, goal, input, constraints, allowed changes, required output, stop condition, verification step

| DO | DON'T |
|----|-------|
| Make the smallest change that fixes the failing test.<br/><br/>Constraints: Do not rename files. Do not reformat unrelated code. Do not change public APIs. Return the full modified file. Explain only the changed lines.<br/><br/>Stop when: the failing test passes, no unrelated tests fail. | Improve this component. |

**Team rule:** Every reusable agent prompt should define what may change, what must not change, and what proves done. Fewer degrees of freedom = lower sensitivity.

---

## 2. Use examples to define judgment calls

Examples are stronger than abstract rules for judgment-heavy tasks (minimal vs over-broad edits, good vs risky dependency bumps, real bug vs speculation).

| DO | DON'T |
|----|-------|
| Minimal change means:<br/>Allowed: one-line condition fix, regression test, type update if needed<br/>Not allowed: variable renames, file moves, rewrites, unrelated formatting, adjacent issues<br/><br/>Example of acceptable: one-line condition fix + one regression test<br/>Example of unacceptable: rewrite with new abstraction, import changes across files, unrelated snapshot updates | Make minimal changes. |

**Team rule:** Avoid "clean", "simple", "robust", "minimal", "safe", "good" without examples — these are prompt-sensitivity traps. Research on gradable adjectives like "strong" shows models apply context-dependent, inconsistent thresholds (arXiv:2305.01020). Add concrete examples instead.

---

## 3. Prefer artifacts over conversation

Workflows brittle when context exists only in chat. Use durable files: TASK.md, PLAN.md, ACCEPTANCE.md, BLOCKED.md, DECISIONS.md, TEST_NOTES.md, CHANGELOG.md.

| BAD WORKFLOW | BETTER WORKFLOW |
|--------------|-----------------|
| Tell agent in chat. Agent works from memory. Agent claims success. | Write task to file. Write acceptance to file. Agent updates progress. Agent records changes and unverified areas. |

Useful pattern:

```text
AGENT_TASK.md

Goal:
<one concrete outcome>

Allowed changes:
<files or areas the agent may touch>

Forbidden changes:
<files or behaviours the agent must not touch>

Done when:
<observable checks>

Verification:
<commands to run>

Report:
<exact output expected at the end>
```

**Team rule:** Important tasks go in the repo, not just chat. Reduces sensitivity to phrasing and context drift.

---

## 4. Split agent work into narrow stages

Large prompts bundle decisions and are sensitive.

| DON'T | DO |
|-------|-----|
| Implement auth, improve UI, clean code, add tests, update docs. | Stage 1: inspect. Stage 2: propose files. Stage 3: implement. Stage 4: verify. Stage 5: report risks. |

Strong default loop for code:
1. Read  2. Restate scope  3. Identify files  4. Make minimal change  5. Run targeted checks  6. Run broader checks if cheap  7. Report result

**Team rule:** Separate cognitive modes (investigator, planner, implementer, reviewer, verifier) = different failure risks. Investigator doesn’t edit. Implementer doesn’t expand scope. Verifier doesn’t trust implementer’s claim.

---

## 5. Make “do not change” as explicit as “do change”

Many failures come from helpful overreach. Words like “clean up”, “improve”, “modernize”, “while you're there” trigger scope creep. **Forbidden actions are essential.**

| Domain | Do Not Change |
|--------|---------------|
| General | Routing, token storage format, API response shape, package versions, lint config, formatting outside touched lines |
| Frontend | Component names, DOM structure (unless required), accessible labels (unless requested), snapshots (without explanation), state management, new dependencies |
| Backend/API | Public response shape, persistence format, retries, caching, validation, permissions |

**Team rule:** Every implementation prompt needs a "Do not change" section. Simplest way to reduce coding-agent sensitivity.

---

## 6. Ask for evidence, not confidence

| DON'T ASK | DO ASK |
|-----------|--------|
| Are you sure? Does this work? Is this correct? (invites plausible summaries) | What command did you run? What passed? What failed? What wasn't checked? What files changed? What behavior proves the fix? |

**Report format:**
```
Changed: - <file>: <reason>
Verified: - <command>: PASS
Not verified: - <thing>: <reason>
Risk: - <specific risk or "none found">
```

**Team rule:** Report verifiable facts, not self-assessments.

Replace "The implementation is robust" with "Passes: pnpm test session, pnpm typecheck. Not checked: browser login flow." Quality gate moves from prose to observable checks.

---

## 7. Use checklists for repeated work

Prompt wording is fragile; checklists are stable.

**Code change:** Before (identify behavior, files, tests, forbidden changes). During (smallest change, no refactors/deps). After (targeted test, typecheck, git diff, report changed files + unverified).

**Dependency update:** Current version → target version → changelog → breaking changes → lockfile → install → tests → transitive changes.

**UI change:** Preserve semantics, keyboard, accessible names, loading/error states. Check responsive (if touched), visual diff (if available).

**Team rule:** Turn common workflows into named checklists. Behavior becomes independent of whoever writes the prompt that day.

---

## 8. Treat model changes as behaviour changes

Robustness doesn't auto-transfer across models. Same prompt may become more verbose, aggressive, literal, speculative, or worse at format/scope (even if reasoning improves).

**Team rule:** Model change = dependency change. Record model, prompt file, commands, failure modes, output format.

When switching models, re-check: obeys "do not change"? Preserves format? Avoids spec edits? Stops when blocked? Reports unverified work honestly?

**Note:** Stronger models aren't always safer — they're more willing to infer, expand, and helpfully rewrite.

---

## 9. Use reviewer agents adversarially

Give reviewers narrow adversarial tasks, not general approval votes.

| DON'T | DO |
|-------|-----|
| Review this implementation. | Review only for scope creep. Check: files outside scope, public API changes, unrelated formatting, new deps, unrequested behavior. Return: PASS or FAIL with evidence. |

Other modes: security, test, accessibility, backwards compatibility, migration risk, prompt compliance.

**Team rule:** One risk class per reviewer (narrow = easier to verify, less prompt-sensitive than broad reviews).

---

## 10. Design prompts around failure modes

Add direct guards for recurring failures.

| Failure | Guard |
|---------|-------|
| Agent updates snapshots blindly. | Do not update snapshots unless behavior intentionally changes. Explain diff first. |
| Agent bumps package versions to fix tests. | Do not change dependencies unless explicitly asked. Stop and report if required. |
| Agent claims browser behavior verified without testing. | Do not claim browser behavior verified without browser test or manual check. List under "Not verified" instead. |

**Team rule:** On each failure, add a concrete guard to the prompt/checklist. Don't add vague warnings ("be careful", "think deeply") — add concrete constraints.

---

# Team defaults for agentic development

**Baseline task prompt template:**

```
Goal: <single concrete outcome>

Scope: Change only what's needed for the goal.

Allowed changes:
- <files/areas>

Do not change:
- public APIs, dependencies, unrelated formatting, unrelated tests, generated files, snapshots (unless visual output intentionally changes)

Process: 1. Inspect  2. Identify smallest change  3. Make change  4. Run most relevant verification  5. Inspect diff  6. Report verifiable results

Done when: <specific command/check passes> or <specific behavior proven>

Final report:
Changed: - <file>: <reason>
Verified: - <command>: <PASS/FAIL>
Not verified: - <anything>
Risk: - <specific risk or "none found">
```

---

# Practical rules to adopt

1. Never rely on one clever prompt for important work.
2. Use stable task shapes: goal, scope, constraints, output, verification.
3. Put important task definitions in files, not just chat.
4. Add examples wherever judgment is required.
5. Always include "Do not change" constraints.
6. Split large tasks into inspect, plan, implement, verify, review.
7. Ask agents for evidence, not confidence.
8. Treat model changes as dependency changes.
9. Use reviewer agents for narrow risk classes.
10. Turn repeated workflows into reusable checklists or task templates.

---

# TL;DR

**Robustness = reducing freedom.**

**Use:** narrower tasks, explicit forbidden changes, examples for judgment, durable files, fixed formats, verification commands, adversarial review, known-failure guards.

**Avoid:** clever wording, broad requests, vague terms, chat-only context, trusting one run, asking if it's correct.
