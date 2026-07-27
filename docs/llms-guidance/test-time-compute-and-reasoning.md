# Test-time compute and reasoning strategies

## Core question

```text
When does spending more inference effort improve the answer?
```

## Short answer

More effort helps when the task has **latent structure**:
- answer can be derived
- task can be decomposed
- intermediate steps can be checked
- bad paths can be rejected
- multiple candidates can converge on the same result

More effort does **not** reliably help when truth is external:
- unknown facts, current facts, version-specific APIs
- private repo context, bad requirements
- weak/missing sources, unclear user intent

```text
Reason harder when the problem is derivation-heavy.
Retrieve when the problem is knowledge-heavy.
Verify when the problem is consequence-heavy.
```

## Evidence base

| Claim | Source | Link |
|---|---|---|
| Zero-shot CoT ("Let's think step by step") improved arithmetic, symbolic, and logical reasoning benchmarks | "Large Language Models are Zero-Shot Reasoners" | https://arxiv.org/abs/2205.11916 |
| Self-consistency improved CoT by sampling multiple reasoning paths and picking the most consistent answer | "Self-Consistency Improves Chain of Thought Reasoning in Language Models" | https://arxiv.org/abs/2203.11171 |
| Tree-of-thought search helped where early choices matter and backtracking is useful (puzzles, planning, search) | "Tree of Thoughts: Deliberate Problem Solving with Large Language Models" | https://arxiv.org/abs/2305.10601 |
| Test-time compute scaling is not uniformly useful; value depends on task difficulty, model capability, scaling method; some methods only work when the model already has a non-trivial chance of solving the task | "Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters" | https://arxiv.org/abs/2408.03314 |
| Surveys group test-time scaling methods by problem structure: sequential reasoning, parallel candidates, tree search, branch-solve-merge, verifiers, adaptive compute allocation | "Test-time Scaling of LLMs: A Survey from A Subproblem Structure Perspective" | https://arxiv.org/abs/2511.14772 |
| (same grouping) | "What, How, Where, and How Well? A Survey on Test-Time Scaling in Large Language Models" | https://arxiv.org/abs/2503.24235 (project site: https://testtimescaling.github.io/) |
| A large 2025 comparison found no single test-time scaling strategy universally dominates; best strategy depends on model type, task difficulty, compute budget | "The Art of Scaling Test-Time Compute for Large Language Models" | https://arxiv.org/abs/2512.02008 |

## Working mental model

Treat test-time compute as **search over possible answers**. Ways to spend extra effort:

```text
1. Think longer
2. Break the task into steps
3. Generate multiple candidates
4. Compare candidates
5. Verify intermediate steps
6. Backtrack from bad paths
7. Ask tools for missing evidence
8. Re-run with a stricter prompt
```

Helps when the answer space has structure. Fails when the model is only searching its own uncertainty.

## The key split

```text
Reasoning problem:      "Given these facts, derive the answer."
Knowledge problem:      "Find the correct facts."
Specification problem:  "Decide what the user actually wants."
Execution problem:      "Make the change safely."
Validation problem:     "Prove the result works."
```

Use different strategies for each.

## DO / DON'T

### Reasoning vs. knowledge substitute

| DO — reason more for derivation-heavy tasks | DON'T — use reasoning as a substitute for knowledge |
|---|---|
| maths, logic, algorithms | latest package APIs |
| debugging | current cloud provider behaviour |
| planning, refactoring strategy | security advisories |
| migration planning | recent model releases |
| constraint solving | changing pricing |
| dependency conflict analysis | current legal or policy rules |
| race condition analysis | undocumented repo conventions |
| test failure diagnosis | private company decisions |
| API design trade-offs | "what does this specific dependency do now?" |
| architecture decision records | |
| multi-step implementation plans | |

- Reason (left column): the answer improves by decomposing the problem and checking intermediate steps.
- Reason (right column): the model cannot reason its way into knowing facts it does not have — use retrieval, docs, source code, tests, or runtime inspection.

### Increase compute vs. don't

| DO increase compute when the model is likely close | DON'T increase compute when the base model is out of depth |
|---|---|
| Condition: model can probably solve the task but may make a local mistake | Condition: model has no reliable path to the answer |
| off-by-one bug | no relevant source files |
| broken type narrowing | no failing test output |
| confusing async ordering | no API docs |
| subtle React state bug | no reproduction |
| failing unit test with enough error output | vague "make it better" |
| choosing between two implementation designs | niche library with unknown current behaviour |
| translating requirements into a small patch | security-sensitive claim with no evidence |

- More reasoning can catch errors (left). More reasoning often creates fluent guesses (right).

## Practical rule

```text
Bottleneck is reasoning  → spend more inference effort.
Bottleneck is evidence   → retrieve better evidence.
Bottleneck is ambiguity  → clarify or state assumptions.
Bottleneck is risk       → verify with tools, tests, or review.
```

## Reasoning strategies

### 1. Chain-of-thought style decomposition

Use when: ordered steps · intermediate values matter · one mistake can poison the answer · constraints must be tracked.

```text
Break the problem into explicit steps.
Check each step before using it.
Keep the final answer separate from the reasoning.
```

Prompt pattern:
```text
Solve this step by step.

Before giving the final answer:
- list the assumptions
- identify the constraints
- check for contradictions
- verify the result against the original request
```

Better for coding:
```text
Analyze the failure path first.

Then propose the smallest fix.

Before giving code:
- check whether the fix changes public behaviour
- check whether it affects unrelated code
- check whether tests need updating
```

| Avoid | Why |
|---|---|
| `Think step by step and be creative.` | Asks for more text, not better control. |

### 2. Hidden reasoning, visible checks

For production prompts, avoid asking the model to dump long reasoning — ask for checks.

```text
Use private reasoning if needed.
Return:
- answer
- assumptions
- checks performed
- remaining uncertainty
```

Why: the useful output is the decision, the evidence, and the verification — not the reasoning transcript.

Good agent instruction:
```text
Reason internally. Do not include a long reasoning trace.

Return:
1. The result
2. The decisive evidence
3. The verification performed
4. Any unresolved risk
```

### 3. Self-consistency

Use when: one correct answer exists · multiple independent solution paths are possible · mistakes vary across attempts · checking the final answer is easier than deriving it once perfectly.

Good fits: arithmetic, logic puzzles, algorithm choice, root-cause analysis, test failure diagnosis, small design decisions, bug hypothesis ranking.

Prompt pattern:
```text
Generate 3 independent candidate explanations.

For each:
- state the mechanism
- state what evidence would support it
- state what evidence would falsify it

Then choose the candidate best supported by the evidence.
```

For coding bugs:
```text
Give 3 plausible root causes.

For each:
- map it to the observed failure
- identify the exact file/function likely involved
- give one command or test that would confirm it

Then pick the most likely cause.
```

| Avoid | Why |
|---|---|
| `Give 10 answers and vote.` | More candidates help only when diverse and checkable. Ten shallow variants are worse than three independent attempts. |

### 4. Best-of-N candidates

Use when: quality varies between generations · outputs can be cheaply judged · task is creative, design-heavy, or implementation-heavy · sampling may find a better solution.

Good fits: naming, UI copy, architecture sketches, implementation options, prompt variants, test strategies, refactoring plans.

Prompt pattern:
```text
Generate 5 candidate approaches.

Score each against:
- correctness
- simplicity
- maintainability
- risk
- testability

Select the best one and explain why.
```

For code:
```text
Generate 3 implementation approaches.

For each:
- files touched
- public behaviour changed
- risk
- test plan

Choose the smallest safe approach.
```

Avoid when: the answer depends on facts · there is no scoring rubric · the model is judging style without constraints · all candidates share the same flawed assumption.

### 5. Verifier pass

Use when: high cost of being wrong · explicit constraints · generated code must compile or preserve behaviour · the model may satisfy one part while breaking another.

Verifier prompt:
```text
Review the proposed answer as a verifier.

Check only against:
- the original request
- the given constraints
- the provided evidence
- known failure modes

Return:
- PASS or FAIL
- specific violations
- minimal required fixes
```

For code:
```text
Verify this patch.

Check:
- does it solve the stated issue?
- does it change unrelated behaviour?
- does it introduce new dependencies?
- does it preserve existing formatting and naming?
- are tests sufficient?
- are there obvious edge cases?

Return PASS/FAIL with exact reasons.
```

| Don't ask | Ask instead |
|---|---|
| `Does this look good?` | `Find violations of these constraints.` |

### 6. Critic pass

A critic finds weaknesses. A verifier checks against criteria.

| Use critic when | Use verifier when |
|---|---|
| exploring designs | deciding whether to accept output |
| looking for hidden risks | checking constraints |
| comparing approaches | validating a patch |
| hardening a plan | gating an agent step |

Critic prompt:
```text
Critique this plan.

Focus on:
- incorrect assumptions
- missing steps
- hidden coupling
- failure modes
- unnecessary scope
- test gaps

Do not rewrite the plan yet.
```

Then:
```text
Revise the plan using only the issues found above.
Keep the scope minimal.
```

### 7. Tree search / branch-solve-merge

Use when: early choices strongly affect the result · backtracking may be needed · solution space has branches · independent subproblems can be solved separately.

Good fits: complex debugging, migration planning, dependency upgrade paths, architecture choices, multi-file refactors, agent workflow design, release strategy, incident analysis.

Prompt pattern:
```text
Branch the problem into 3 possible solution paths.

For each path:
- assumptions
- steps
- risks
- validation method
- rollback plan

Then merge the strongest parts into one final plan.
```

For agents:
```text
Explore these branches separately:
1. smallest code change
2. safest long-term design
3. fastest unblock

Compare them.

Choose one path, or combine them only if combining does not increase scope.
```

Avoid tree search for simple edits.

| Bad | Use instead |
|---|---|
| `Change this button label from Save to Submit. Explore multiple solution trees.` | Direct edit. |

### 8. Deliberation budget

Do not always max out reasoning. Match a budget to task risk.

```text
Low risk:       direct answer
Medium risk:    reason + check
High risk:      retrieve + reason + verify
Very high risk: retrieve + independent candidates + verifier + tests/tool execution
```

Example budgets:
```text
Small syntax question:
  1 pass

Bug diagnosis:
  2 passes — hypothesis, verification

Risky refactor:
  4 passes — understand, plan, implement, verify

Unknown API:
  retrieval first, reasoning second
```

## Agentic development guidance

### Prompt forms

In agentic development, "prompt" means more than chat text. Treat all of these as control surfaces:
```text
- user request
- system instructions
- repo instructions
- skill files
- tool descriptions
- task plans
- agent roles
- memory/context files
- checklists
- test commands
- stop conditions
- verification gates
```

### DO / DON'T — explicit strategy

| DO make reasoning strategy explicit | DON'T ask for "more thought" without defining better |
|---|---|
| Bad: `Fix the bug.` | Bad: `Think harder.` |
| Better: `Fix the bug with the smallest safe change.`<br>Process:<br>1. Identify the failing behaviour.<br>2. Find the smallest relevant code path.<br>3. Make only the required edit.<br>4. Run the narrowest relevant test.<br>5. Report what changed and how it was verified. | Better: Before answering, check:<br>- are there missing facts?<br>- are there conflicting constraints?<br>- does the solution depend on current API behaviour?<br>- can the answer be verified?<br>- what would make this answer wrong? |

### DO separate generation from verification

| Bad | Better |
|---|---|
| `Write the code and make sure it is correct.` | Step 1: Propose the minimal code change.<br>Step 2: Apply the change.<br>Step 3: Verify against the original requirement.<br>Step 4: Run the narrowest relevant test.<br>Step 5: If verification fails, stop and report the failure. |

### DO make stop conditions explicit

Useful for agents:
```text
Stop if:
- required files are missing
- tests fail for an unrelated reason
- the task requires a product decision
- the fix requires changing public behaviour
- the tool output contradicts the current plan
```

Why: without stop conditions, extra reasoning often becomes extra scope.

### DO use more compute before irreversible or broad changes

Examples: deleting files, changing schemas, updating dependencies, modifying auth, altering routing, broad refactors, changing generated files, editing CI/CD, changing permissions, touching security-sensitive code.

```text
Before making changes, classify the risk.

If high risk:
- propose the exact files to edit
- explain why each file is necessary
- wait before broad changes
- prefer a reversible patch
```

### DON'T let agents use reasoning to justify scope creep

| Bad behaviour | Guardrail |
|---|---|
| The agent sees a small bug and rewrites nearby code because it found a "better" design. | Make the smallest change that satisfies the request. Do not refactor, rename, reformat, reorder, or change adjacent behaviour unless required. If a larger change seems useful, report it separately. |

### Where extra reasoning helps most in coding

| Area | Use more reasoning? | Notes |
|---|---|---|
| Debugging | Yes | Debugging is often a search problem. |
| Planning | Yes | Benefits from decomposition, constraints, sequencing, risk checks. |
| Refactoring | Yes, but constrain hard | Preserve public behaviour; no unrelated changes. |
| Fact lookup | No — retrieve first | Answer only from retrieved evidence. |
| Dependency/API work | Retrieval first, then reasoning | Check current docs/source for the version in use. |
| Security-sensitive work | Retrieval + verification | Do not rely on memory. |

Debugging prompt:
```text
Diagnose the failure.

Use this order:
1. Restate the observed failure.
2. Identify the code path.
3. Generate 3 plausible causes.
4. Rank them by evidence.
5. Propose the smallest test or inspection to distinguish them.
6. Make only the fix supported by evidence.
```
Avoid: `Guess the fix from the error message alone.`

Planning prompt:
```text
Create an implementation plan.

Include:
- assumptions
- non-goals
- files likely touched
- order of changes
- verification after each step
- rollback points
```

Refactoring prompt:
```text
Refactor only the named area.

Constraints:
- preserve public behaviour
- no dependency changes
- no formatting-only edits
- no unrelated renames
- tests must pass before and after
- report any larger cleanup separately
```

Fact lookup prompt:
```text
Use current official docs or source code.

Answer only from retrieved evidence.
If evidence is missing or conflicting, say so.
Do not infer current API behaviour from memory.
```

Dependency/API prompt:
```text
Check the current docs/source for this version.

Then:
- identify the relevant API contract
- compare it to our usage
- propose the smallest change
- include a verification command
```

Security-sensitive prompt:
```text
Do not rely on memory.

Use authoritative sources where possible.
Separate:
- known facts
- assumptions
- risks
- recommended action
- verification steps
```

## Prompt patterns for test-time compute

**Reasoned answer** — medium-complexity tasks:
```text
Answer the question.

Before finalising:
- identify assumptions
- check constraints
- consider one counterexample
- correct the answer if needed

Return only the final answer and the checks.
```

**Candidates + selection** — multiple plausible approaches:
```text
Give 3 candidate solutions.

For each:
- when it works
- when it fails
- implementation cost
- risk
- verification

Then choose the best candidate for the stated constraints.
```

**Hypothesis debugging** — bugs:
```text
Given the error and code, produce 3 hypotheses.

For each:
- evidence for
- evidence against
- one confirming check

Then choose the next action.
Do not patch until a hypothesis is supported.
```

**Verifier gate** — before accepting output:
```text
Verify the answer against the original request.

Check:
- correctness
- completeness
- constraint violations
- unsupported claims
- missing tests
- unnecessary scope

Return PASS or FAIL.
If FAIL, list only required fixes.
```

**Source-grounded reasoning** — current or exact facts:
```text
Use sources first.

Then answer.

Rules:
- cite the source for each important factual claim
- distinguish source facts from inference
- do not fill gaps from memory
- say "not found" when evidence is missing
```

**Implementation with gated verification** — agentic coding:
```text
Implement the requested change.

Rules:
- inspect before editing
- change only necessary files
- preserve unrelated formatting
- run the narrowest relevant test
- if the test fails, inspect once and either fix or report clearly
- do not continue after two failed attempts without new evidence
```

## Decision table

| Task type | More reasoning? | Retrieval? | Multiple candidates? | Verifier? |
|---|---:|---:|---:|---:|
| Simple known syntax | Low | Low | No | No |
| Current API usage | Medium | High | Sometimes | Yes |
| Maths / logic | High | Low | Yes | Yes |
| Debugging | High | Medium | Yes | Yes |
| Planning | High | Medium | Yes | Yes |
| Refactoring | Medium | Medium | Sometimes | Yes |
| Security claim | Medium | High | No | Yes |
| Legal / policy / pricing | Low | High | No | Yes |
| UI copy | Medium | Low | Yes | Optional |
| Architecture | High | Medium | Yes | Yes |
| Unknown repo behaviour | Medium | High repo inspection | Sometimes | Yes |

## Failure modes

| # | Failure | Cause | Mitigation |
|---|---|---|---|
| 1 | Confident nonsense | The model spends more effort rationalising an unsupported answer. | Ask for evidence before reasoning. Ask for uncertainty. Ask what would falsify the answer. |
| 2 | Reasoning theatre | The model produces long step-by-step text without improving correctness. | Ask for checks, not a transcript. Use tests, tools, or sources. |
| 3 | Candidate collapse | Multiple candidates are superficial variants of the same idea. | Require candidates to use different assumptions or mechanisms. Better prompt: `Generate 3 genuinely different approaches. They must differ in mechanism, not wording.` |
| 4 | Bad verifier | The same model approves its own flawed answer. | Give the verifier explicit criteria. Use external checks where possible. Prefer tests over self-review. |
| 5 | Extra reasoning increases scope | The model discovers adjacent improvements and treats them as part of the task. | Define non-goals. Require minimal edits. Report optional improvements separately. |
| 6 | Voting selects a popular wrong answer | Samples share the same false assumption. | Use source grounding. Use independent evidence. Require adversarial checks. |

## Evergreen principles

### 1. More compute is not more truth

Extra reasoning can improve derivation. It cannot create missing facts.
```text
Reasoning improves use of known information.
Retrieval improves access to missing information.
Verification improves trust.
```

### 2. Match the strategy to the bottleneck

```text
Unclear goal:        clarify or state assumptions
Missing facts:        retrieve
Hard derivation:      reason step by step
Many plausible paths: generate candidates
Risky answer:         verify
Executable task:      test
```

### 3. Prefer checkable reasoning over verbose reasoning

| Bad | Better |
|---|---|
| `Explain your reasoning in detail.` | `Show assumptions, checks, and final answer.` |

### 4. Use multiple candidates only when selection is possible

Multiple candidates are useful only with: a scoring rubric, evidence, tests, constraints, a verifier. Without these, best-of-N is just more guesses.

### 5. Use verifiers for constraints, not taste

| Good verifier criteria | Weak verifier criteria |
|---|---|
| compiles | looks good |
| tests pass | seems reasonable |
| requirement satisfied | is elegant |
| no unrelated files changed | feels right |
| no unsupported factual claims | |
| no public API change | |

### 6. Use tools when the world matters

For software engineers, the best verifier is often not another prompt. It is: typecheck, unit test, integration test, lint, build, grep, git diff, runtime reproduction, official docs, source inspection.

### 7. Spend compute where mistakes are expensive

| Use deeper reasoning for | Use direct execution for |
|---|---|
| high blast radius | low-risk edits |
| hard rollback | obvious typo fixes |
| security impact | small copy changes |
| data migration | mechanical changes with tests |
| dependency upgrade | |
| production incident | |
| unclear ownership | |
| flaky behaviour | |

### 8. Easy, medium, impossible

Before spending more inference effort, classify the task:
```text
Easy:      model likely knows/derives it directly. Use direct answer.
Medium:    model may solve it with decomposition/checking. Use reasoning + verification.
Impossible from context: missing facts or underspecified. Retrieve, inspect, ask, or state limits.
```
Do not treat impossible-from-context as hard reasoning.

## Recommended default for agentic coding prompts

```text
Use this operating mode:

1. Classify the task:
   - knowledge lookup
   - reasoning
   - implementation
   - verification
   - ambiguous

2. If knowledge lookup:
   - use current docs, repo files, or tool output
   - do not rely on memory for versioned facts

3. If reasoning:
   - decompose the problem
   - track constraints
   - check for contradictions

4. If implementation:
   - make the smallest safe change
   - avoid unrelated refactors
   - preserve existing style

5. If verification:
   - run the narrowest relevant check
   - report PASS/FAIL
   - include exact failure if any

6. Stop when:
   - required evidence is missing
   - the task requires a product decision
   - verification fails twice without new evidence
   - the fix would exceed the requested scope
```

## Minimal reusable checklist

```text
Before asking a model to think harder, ask:

1. Is this a reasoning problem or a knowledge problem?
2. Is the needed evidence already present?
3. Can the answer be checked?
4. Would multiple candidates be meaningfully different?
5. Is there a clear verifier?
6. What is the cost of being wrong?
7. What should the model stop doing?
```

## Practical one-line rule

```text
Use more reasoning to search a solution space; use retrieval to find truth; use verification to earn trust.
```
