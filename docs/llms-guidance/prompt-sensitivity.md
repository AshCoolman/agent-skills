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

A prompt is weaker when it depends on prose interpretation.

A prompt is stronger when it gives the model a stable task shape:

```text
- role
- goal
- input
- constraints
- allowed changes
- required output
- stop condition
- verification step
```

Bad:

```text
Improve this component.
```

Better:

```text
Make the smallest change that fixes the failing test.

Constraints:
- Do not rename files.
- Do not reformat unrelated code.
- Do not change public APIs.
- Return the full modified file.
- Explain only the changed lines.

Stop when:
- the failing test passes
- no unrelated tests fail
```

Practical team rule:

```text
Every reusable agent prompt should define:
1. what the agent may change
2. what it must not change
3. what evidence proves the task is done
```

This reduces prompt sensitivity because the agent has fewer degrees of freedom.

---

## 2. Use examples to define judgment calls

Instructions are often too abstract.

Examples are better when the task contains judgment:

```text
- good vs bad refactor
- acceptable vs risky dependency change
- useful vs noisy summary
- minimal vs over-broad code edit
- real bug vs speculative issue
```

Bad:

```text
Make minimal changes.
```

Better:

```text
Minimal change means:

Allowed:
- changing the condition that causes the bug
- adding a regression test for that bug
- updating a nearby type if required

Not allowed:
- renaming variables for style
- moving files
- replacing the implementation
- changing unrelated formatting
- fixing nearby issues not requested
```

Even better:

```text
Example of acceptable change:
- one-line condition fix
- one focused regression test

Example of unacceptable change:
- replacing the component with a new abstraction
- changing imports across unrelated files
- updating snapshots unrelated to the bug
```

Practical team rule:

```text
When a prompt contains vague words like "clean", "simple", "robust", "minimal", "safe", or "good", add examples.
```

These words are prompt-sensitivity traps.

Research on the gradable adjective "strong" shows models apply an implicit,
context-dependent threshold for when the word counts as true (arXiv:2305.01020)
— evidence that vague terms carry a fuzzy boundary the model has to infer,
not a fixed cutoff you can rely on it guessing the same way twice. The paper
studies "strong" specifically, not "clean"/"simple"/"robust", and does not
compare thresholds across different models — treat the extension to other
vague adjectives and cross-model variation as a reasonable inference, not a
tested finding.

---

## 3. Prefer artifacts over conversation

Agentic workflows become brittle when the important context only exists in the chat.

Prefer durable artifacts:

```text
- TASK.md
- PLAN.md
- ACCEPTANCE.md
- BLOCKED.md
- DECISIONS.md
- TEST_NOTES.md
- CHANGELOG.md
```

Bad workflow:

```text
Tell the agent what to do in chat.
Agent works from memory.
Agent claims success.
```

Better workflow:

```text
Write the task into a file.
Write acceptance criteria into a file.
Agent updates progress in a file.
Agent records what it changed.
Agent records what it could not verify.
```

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

Practical team rule:

```text
If the task matters, put it in the repo.
Do not leave the task definition only in the chat.
```

This makes the work less sensitive to chat phrasing and context-window drift.

---

## 4. Split agent work into narrow stages

Large prompts are sensitive because they bundle too many decisions.

Bad:

```text
Implement auth, improve the UI, clean up the code, add tests, and update docs.
```

Better:

```text
Stage 1: inspect only
Stage 2: propose exact files to change
Stage 3: implement smallest change
Stage 4: run verification
Stage 5: summarize risks and leftovers
```

For coding agents, a strong default loop is:

```text
1. Read
2. Restate scope
3. Identify files
4. Make minimal change
5. Run targeted checks
6. Run broader checks if cheap
7. Report exact result
```

Practical team rule:

```text
Do not ask an agent to design, implement, verify, and refactor in one unbounded step.
```

Use separate prompts for separate cognitive modes:

```text
- investigator
- planner
- implementer
- reviewer
- verifier
```

This matters because each mode has different failure risks.

An investigator should not edit code.

An implementer should not silently expand scope.

A verifier should not trust the implementer’s summary.

---

## 5. Make “do not change” as explicit as “do change”

Many agent failures are caused by helpful overreach.

The model sees adjacent problems and tries to fix them.

That makes output sensitive to wording like:

```text
clean up
improve
make better
modernize
tidy
while you're there
```

For agentic development, forbidden actions are essential.

Example:

```text
Change only:
- src/auth/session.ts
- tests/session.test.ts

Do not change:
- routing
- token storage format
- API response shape
- package versions
- lint config
- formatting outside touched lines
```

For frontend work:

```text
Do not:
- change component names
- alter DOM structure unless required
- change accessible labels unless requested
- update snapshots without explaining why
- replace existing state management
- introduce new dependencies
```

For backend/API work:

```text
Do not:
- change public response shape
- change persistence format
- add retries
- add caching
- weaken validation
- broaden permissions
```

Practical team rule:

```text
Every implementation prompt should include a "Do not change" section.
```

This is one of the simplest ways to reduce prompt sensitivity in coding agents.

---

## 6. Ask for evidence, not confidence

Do not ask:

```text
Are you sure?
Does this work?
Is this correct?
```

These invite plausible summaries.

Ask for evidence:

```text
What command did you run?
What passed?
What failed?
What was not checked?
What files changed?
What behaviour proves the fix?
```

Better final report format:

```text
Changed:
- <file>: <reason>

Verified:
- <command>: PASS

Not verified:
- <thing not checked>: <reason>

Risk:
- <specific remaining risk, or "none found">
```

Practical team rule:

```text
Agents should report verifiable facts, not self-assessments.
```

Replace:

```text
The implementation is robust.
```

With:

```text
The implementation passes:
- pnpm test session
- pnpm typecheck

Not checked:
- browser login flow
```

This reduces sensitivity because the quality gate moves out of the model’s prose and into observable checks.

---

## 7. Use checklists for repeated work

Prompt wording is fragile.

Checklists are more stable.

For repeated team tasks, create fixed checklists.

Example: code change checklist

```text
Before editing:
- identify requested behaviour
- identify files likely to change
- identify tests covering the behaviour
- identify forbidden changes

During editing:
- make smallest viable change
- avoid unrelated refactors
- avoid dependency changes unless requested

After editing:
- run targeted test
- run typecheck if relevant
- inspect git diff
- report changed files
- report unverified areas
```

Example: dependency update checklist

```text
- confirm current version
- confirm target version
- read official changelog
- check breaking changes
- update lockfile
- run install
- run tests
- report changed transitive packages
```

Example: UI change checklist

```text
- preserve existing semantics
- preserve keyboard behaviour
- preserve accessible names
- preserve loading/error states
- check responsive layout if touched
- check visual diff if available
```

Practical team rule:

```text
Do not re-prompt common workflows from scratch.
Turn them into named checklists.
```

This makes agent behaviour less dependent on whoever wrote the prompt that day.

---

## 8. Treat model changes as behaviour changes

Prompt robustness does not automatically transfer across models.

A prompt that works well on one model may become:

```text
- more verbose
- more aggressive
- more literal
- more speculative
- worse at following format
- better at reasoning but worse at restraint
- better at code but worse at scope control
```

Practical team rule:

```text
Changing model is equivalent to changing a dependency.
```

For important agent workflows, record:

```text
- model used
- prompt or task file used
- commands run
- known failure modes
- accepted output format
```

When switching models, re-check only the critical behaviours:

```text
- does it obey "do not change"?
- does it preserve output format?
- does it avoid speculative edits?
- does it stop when blocked?
- does it report unverified work honestly?
```

Do not assume a stronger model is safer.

Larger or newer models may be more capable, but also more willing to infer, expand, or "helpfully" rewrite.

---

## 9. Use reviewer agents adversarially

Do not use a second agent to say whether the first agent did a good job in general.

Give the reviewer a narrow adversarial task.

Bad:

```text
Review this implementation.
```

Better:

```text
Review only for scope creep.

Check:
- files changed outside requested scope
- public API changes
- unrelated formatting changes
- new dependencies
- behaviour not requested by the task

Return:
- PASS if no scope creep found
- FAIL with exact file/line evidence
```

Other useful reviewer modes:

```text
- security reviewer
- test reviewer
- accessibility reviewer
- backwards compatibility reviewer
- migration risk reviewer
- prompt compliance reviewer
```

Practical team rule:

```text
Reviewer agents should check one risk class at a time.
```

Broad reviews are more sensitive to prompt wording.

Narrow reviews are easier to verify.

---

## 10. Design prompts around failure modes

The most useful prompt improvements come from known failures.

For each recurring agent failure, add a direct guard.

Example failure:

```text
Agent updates snapshots without checking why.
```

Prompt guard:

```text
Do not update snapshots unless the requested behaviour intentionally changes rendered output.
If a snapshot fails, explain the diff first.
```

Example failure:

```text
Agent changes package versions to fix a test.
```

Prompt guard:

```text
Do not change dependencies unless the task explicitly asks for it.
If you think a dependency change is required, stop and report why.
```

Example failure:

```text
Agent claims browser behaviour works without opening the browser.
```

Prompt guard:

```text
Do not claim browser behaviour was verified unless you ran a browser-based test or manually checked it.
Otherwise list it under "Not verified".
```

Practical team rule:

```text
Every time an agent fails, update the workflow prompt or checklist with a specific guard.
```

Do not add vague warnings like:

```text
Be careful.
Avoid mistakes.
Think deeply.
```

Add concrete behavioural constraints.

---

# Team defaults for agentic development

Use this as a baseline task prompt.

```text
Goal:
<single concrete outcome>

Scope:
Change only what is needed for the goal.

Allowed changes:
- <files/areas>

Do not change:
- public APIs unless explicitly requested
- dependencies unless explicitly requested
- unrelated formatting
- unrelated tests
- generated files unless required
- snapshots unless the visual/rendered output intentionally changed

Process:
1. Inspect before editing.
2. Identify the smallest viable change.
3. Make the change.
4. Run the most relevant verification.
5. Inspect the diff.
6. Report only verifiable results.

Done when:
- <specific command/check passes>
- <specific behaviour is proven>

Final report:
Changed:
- <file>: <reason>

Verified:
- <command>: <PASS/FAIL>

Not verified:
- <anything not checked>

Risk:
- <specific risk or "none found">
```

---

# Practical rules to adopt

```text
1. Never rely on one clever prompt for important work.

2. Use stable task shapes:
   goal, scope, constraints, output, verification.

3. Put important task definitions in files, not just chat.

4. Add examples wherever judgment is required.

5. Always include "Do not change" constraints.

6. Split large tasks into inspect, plan, implement, verify, review.

7. Ask agents for evidence, not confidence.

8. Treat model changes as dependency changes.

9. Use reviewer agents for narrow risk classes.

10. Turn repeated workflows into reusable checklists or task templates.
```

---

# Short version

```text
Prompt robustness in agentic development comes from reducing freedom.

Use:
- narrower tasks
- explicit forbidden changes
- examples for judgment calls
- durable task files
- fixed output formats
- verification commands
- adversarial review
- known-failure guards

Avoid:
- clever wording
- broad requests
- vague quality terms
- chat-only context
- trusting one successful run
- asking the model whether it is correct
```
