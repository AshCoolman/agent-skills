# Test-time compute and reasoning strategies

## Core question

```text
When does spending more inference effort improve the answer?
```

## Short answer

More inference effort helps when the task has **latent structure** the model can exploit:

- the answer can be derived
- the task can be decomposed
- intermediate steps can be checked
- bad paths can be rejected
- multiple candidate solutions can converge on the same result

More inference effort does **not** reliably help when the task is missing external truth:

- unknown facts
- current facts
- version-specific APIs
- private repo context
- bad requirements
- weak or missing sources
- unclear user intent

For engineering work:

```text
Reason harder when the problem is derivation-heavy.
Retrieve when the problem is knowledge-heavy.
Verify when the problem is consequence-heavy.
```

## Evidence base

The useful evidence is consistent but narrow:

- Zero-shot chain-of-thought prompting improved arithmetic, symbolic, and logical reasoning benchmarks by adding a simple reasoning instruction such as “Let’s think step by step.”
  - Source: “Large Language Models are Zero-Shot Reasoners”
  - https://arxiv.org/abs/2205.11916

- Self-consistency improved chain-of-thought by sampling multiple reasoning paths and selecting the answer that appeared most consistently.
  - Source: “Self-Consistency Improves Chain of Thought Reasoning in Language Models”
  - https://arxiv.org/abs/2203.11171

- Tree-of-thought style search helped on tasks where early choices matter and backtracking is useful, such as puzzles, planning, and search problems.
  - Source: “Tree of Thoughts: Deliberate Problem Solving with Large Language Models”
  - https://arxiv.org/abs/2305.10601

- Test-time compute scaling is not uniformly useful. Its value depends on task difficulty, model capability, and the scaling method used. Some methods work better only when the model has a non-trivial chance of solving the task already.
  - Source: “Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters”
  - https://arxiv.org/abs/2408.03314

- Recent surveys group test-time scaling methods by problem structure: sequential reasoning, parallel candidates, tree search, branch-solve-merge, verifiers, and adaptive compute allocation.
  - Source: “Test-time Scaling of LLMs: A Survey from A Subproblem Structure Perspective”
  - https://arxiv.org/abs/2511.14772
  - Source: “What, How, Where, and How Well? A Survey on Test-Time Scaling in Large Language Models”
  - https://arxiv.org/abs/2503.24235
  - Project site: https://testtimescaling.github.io/

- A large 2025 comparison found no single test-time scaling strategy universally dominates. The best strategy depends on model type, task difficulty, and compute budget.
  - Source: “The Art of Scaling Test-Time Compute for Large Language Models”
  - https://arxiv.org/abs/2512.02008

## Working mental model

Treat test-time compute as **search over possible answers**.

The model can spend extra effort in several ways:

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

This helps when the answer space has structure.

It fails when the model is only searching its own uncertainty.

## The key split

```text
Reasoning problem:
  "Given these facts, derive the answer."

Knowledge problem:
  "Find the correct facts."

Specification problem:
  "Decide what the user actually wants."

Execution problem:
  "Make the change safely."

Validation problem:
  "Prove the result works."
```

Use different strategies for each.

## DO / DON’T

### DO use more reasoning for derivation-heavy tasks

Good fits:

- maths
- logic
- algorithms
- debugging
- planning
- refactoring strategy
- migration planning
- constraint solving
- dependency conflict analysis
- race condition analysis
- test failure diagnosis
- API design trade-offs
- architecture decision records
- multi-step implementation plans

Reason:

```text
The answer can be improved by decomposing the problem and checking intermediate steps.
```

### DON’T use more reasoning as a substitute for knowledge

Bad fits:

- latest package APIs
- current cloud provider behaviour
- security advisories
- recent model releases
- changing pricing
- current legal or policy rules
- undocumented repo conventions
- private company decisions
- “what does this specific dependency do now?”

Reason:

```text
The model cannot reason its way into knowing facts it does not have.
```

Use retrieval, docs, source code, tests, or runtime inspection.

### DO increase compute when the model is likely close

Good condition:

```text
The model can probably solve the task, but may make a local mistake.
```

Examples:

- off-by-one bug
- broken type narrowing
- confusing async ordering
- subtle React state bug
- failing unit test with enough error output
- choosing between two implementation designs
- translating requirements into a small patch

More reasoning can catch errors.

### DON’T increase compute when the base model is out of depth

Bad condition:

```text
The model has no reliable path to the answer.
```

Examples:

- no relevant source files
- no failing test output
- no API docs
- no reproduction
- vague “make it better”
- niche library with unknown current behaviour
- security-sensitive claim with no evidence

More reasoning here often creates fluent guesses.

## Practical rule

```text
If the bottleneck is reasoning:
  spend more inference effort.

If the bottleneck is evidence:
  retrieve better evidence.

If the bottleneck is ambiguity:
  clarify or state assumptions.

If the bottleneck is risk:
  verify with tools, tests, or review.
```

## Reasoning strategies

## 1. Chain-of-thought style decomposition

Use when:

- task has ordered steps
- intermediate values matter
- one mistake can poison the answer
- the model needs to track constraints

Do:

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

Avoid:

```text
Think step by step and be creative.
```

Why:

```text
It asks for more text, not better control.
```

## 2. Hidden reasoning, visible checks

For production prompts, avoid asking the model to dump long reasoning. Ask for checks.

Do:

```text
Use private reasoning if needed.
Return:
- answer
- assumptions
- checks performed
- remaining uncertainty
```

Why:

```text
The useful output is not the reasoning transcript.
The useful output is the decision, the evidence, and the verification.
```

Good agent instruction:

```text
Reason internally. Do not include a long reasoning trace.

Return:
1. The result
2. The decisive evidence
3. The verification performed
4. Any unresolved risk
```

## 3. Self-consistency

Use when:

- there is one correct answer
- multiple independent solution paths are possible
- mistakes are likely to vary across attempts
- checking the final answer is easier than deriving it once perfectly

Good fits:

- arithmetic
- logic puzzles
- algorithm choice
- root-cause analysis
- test failure diagnosis
- small design decisions
- bug hypothesis ranking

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

Avoid:

```text
Give 10 answers and vote.
```

Why:

```text
More candidates help only when they are diverse and checkable.
Ten shallow variants are worse than three independent attempts.
```

## 4. Best-of-N candidates

Use when:

- quality varies between generations
- outputs can be cheaply judged
- the task is creative, design-heavy, or implementation-heavy
- the model may find a better solution through sampling

Good fits:

- naming
- UI copy
- architecture sketches
- implementation options
- prompt variants
- test strategies
- refactoring plans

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

Avoid when:

- the answer depends on facts
- there is no scoring rubric
- the model is judging style without constraints
- all candidates come from the same flawed assumption

## 5. Verifier pass

Use when:

- the answer has high cost of being wrong
- the task has explicit constraints
- generated code must compile or preserve behaviour
- the model may satisfy one part while breaking another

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

Do not ask:

```text
Does this look good?
```

Ask:

```text
Find violations of these constraints.
```

## 6. Critic pass

A critic finds weaknesses. A verifier checks against criteria.

Use critic when:

- exploring designs
- looking for hidden risks
- comparing approaches
- hardening a plan

Use verifier when:

- deciding whether to accept output
- checking constraints
- validating a patch
- gating an agent step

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

## 7. Tree search / branch-solve-merge

Use when:

- early choices strongly affect the result
- backtracking may be needed
- the solution space has branches
- independent subproblems can be solved separately

Good fits:

- complex debugging
- migration planning
- dependency upgrade paths
- architecture choices
- multi-file refactors
- agent workflow design
- release strategy
- incident analysis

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

Bad:

```text
Change this button label from Save to Submit.
Explore multiple solution trees.
```

Use direct edit instead.

## 8. Deliberation budget

Do not always max out reasoning.

Use a budget matched to task risk.

```text
Low risk:
  direct answer

Medium risk:
  reason + check

High risk:
  retrieve + reason + verify

Very high risk:
  retrieve + independent candidates + verifier + tests/tool execution
```

Example budgets:

```text
Small syntax question:
  1 pass

Bug diagnosis:
  2 passes
  - hypothesis
  - verification

Risky refactor:
  4 passes
  - understand
  - plan
  - implement
  - verify

Unknown API:
  retrieval first
  reasoning second
```

## Agentic development guidance

## Prompt forms

In agentic development, “prompt” means more than chat text.

It includes:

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

Treat all of these as control surfaces.

## DO make reasoning strategy explicit in the prompt

Bad:

```text
Fix the bug.
```

Better:

```text
Fix the bug with the smallest safe change.

Process:
1. Identify the failing behaviour.
2. Find the smallest relevant code path.
3. Make only the required edit.
4. Run the narrowest relevant test.
5. Report what changed and how it was verified.
```

## DON’T ask for “more thought” without defining what better means

Bad:

```text
Think harder.
```

Better:

```text
Before answering, check:
- are there missing facts?
- are there conflicting constraints?
- does the solution depend on current API behaviour?
- can the answer be verified?
- what would make this answer wrong?
```

## DO separate generation from verification

Bad:

```text
Write the code and make sure it is correct.
```

Better:

```text
Step 1: Propose the minimal code change.
Step 2: Apply the change.
Step 3: Verify against the original requirement.
Step 4: Run the narrowest relevant test.
Step 5: If verification fails, stop and report the failure.
```

## DO make stop conditions explicit

Useful for agents:

```text
Stop if:
- required files are missing
- tests fail for an unrelated reason
- the task requires a product decision
- the fix requires changing public behaviour
- the tool output contradicts the current plan
```

Why:

```text
Without stop conditions, extra reasoning often becomes extra scope.
```

## DO use more compute before irreversible or broad changes

Examples:

- deleting files
- changing schemas
- updating dependencies
- modifying auth
- altering routing
- broad refactors
- changing generated files
- editing CI/CD
- changing permissions
- touching security-sensitive code

Prompt pattern:

```text
Before making changes, classify the risk.

If high risk:
- propose the exact files to edit
- explain why each file is necessary
- wait before broad changes
- prefer a reversible patch
```

## DON’T let agents use reasoning to justify scope creep

Bad behaviour:

```text
The agent sees a small bug and rewrites nearby code because it found a “better” design.
```

Guardrail:

```text
Make the smallest change that satisfies the request.
Do not refactor, rename, reformat, reorder, or change adjacent behaviour unless required.
If a larger change seems useful, report it separately.
```

## Where extra reasoning helps most in coding

## Debugging

Use more reasoning.

Debugging is often a search problem.

Good prompt:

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

Avoid:

```text
Guess the fix from the error message alone.
```

## Planning

Use more reasoning.

Planning benefits from decomposition, constraints, sequencing, and risk checks.

Good prompt:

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

## Refactoring

Use more reasoning, but constrain it hard.

Good prompt:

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

## Fact lookup

Do not use more reasoning first.

Good prompt:

```text
Use current official docs or source code.

Answer only from retrieved evidence.
If evidence is missing or conflicting, say so.
Do not infer current API behaviour from memory.
```

## Dependency/API work

Use retrieval first, then reasoning.

Good prompt:

```text
Check the current docs/source for this version.

Then:
- identify the relevant API contract
- compare it to our usage
- propose the smallest change
- include a verification command
```

## Security-sensitive work

Use retrieval and verification.

Good prompt:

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

## Pattern: reasoned answer

Use for medium-complexity tasks.

```text
Answer the question.

Before finalising:
- identify assumptions
- check constraints
- consider one counterexample
- correct the answer if needed

Return only the final answer and the checks.
```

## Pattern: candidates + selection

Use when multiple approaches are plausible.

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

## Pattern: hypothesis debugging

Use for bugs.

```text
Given the error and code, produce 3 hypotheses.

For each:
- evidence for
- evidence against
- one confirming check

Then choose the next action.
Do not patch until a hypothesis is supported.
```

## Pattern: verifier gate

Use before accepting output.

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

## Pattern: source-grounded reasoning

Use for current or exact facts.

```text
Use sources first.

Then answer.

Rules:
- cite the source for each important factual claim
- distinguish source facts from inference
- do not fill gaps from memory
- say “not found” when evidence is missing
```

## Pattern: implementation with gated verification

Use for agentic coding.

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

## 1. Confident nonsense

Cause:

```text
The model spends more effort rationalising an unsupported answer.
```

Mitigation:

```text
Ask for evidence before reasoning.
Ask for uncertainty.
Ask what would falsify the answer.
```

## 2. Reasoning theatre

Cause:

```text
The model produces long step-by-step text without improving correctness.
```

Mitigation:

```text
Ask for checks, not a transcript.
Use tests, tools, or sources.
```

## 3. Candidate collapse

Cause:

```text
Multiple candidates are superficial variants of the same idea.
```

Mitigation:

```text
Require candidates to use different assumptions or mechanisms.
```

Better prompt:

```text
Generate 3 genuinely different approaches.
They must differ in mechanism, not wording.
```

## 4. Bad verifier

Cause:

```text
The same model approves its own flawed answer.
```

Mitigation:

```text
Give the verifier explicit criteria.
Use external checks where possible.
Prefer tests over self-review.
```

## 5. Extra reasoning increases scope

Cause:

```text
The model discovers adjacent improvements and treats them as part of the task.
```

Mitigation:

```text
Define non-goals.
Require minimal edits.
Report optional improvements separately.
```

## 6. Voting selects a popular wrong answer

Cause:

```text
Samples share the same false assumption.
```

Mitigation:

```text
Use source grounding.
Use independent evidence.
Require adversarial checks.
```

## Evergreen principles

## 1. More compute is not more truth

Extra reasoning can improve derivation.

It cannot create missing facts.

```text
Reasoning improves use of known information.
Retrieval improves access to missing information.
Verification improves trust.
```

## 2. Match the strategy to the bottleneck

```text
Unclear goal:
  clarify or state assumptions

Missing facts:
  retrieve

Hard derivation:
  reason step by step

Many plausible paths:
  generate candidates

Risky answer:
  verify

Executable task:
  test
```

## 3. Prefer checkable reasoning over verbose reasoning

Bad:

```text
Explain your reasoning in detail.
```

Better:

```text
Show assumptions, checks, and final answer.
```

## 4. Use multiple candidates only when selection is possible

Multiple candidates are useful only if you have:

```text
- a scoring rubric
- evidence
- tests
- constraints
- a verifier
```

Without these, best-of-N is just more guesses.

## 5. Use verifiers for constraints, not taste

Good verifier criteria:

```text
- compiles
- tests pass
- requirement satisfied
- no unrelated files changed
- no unsupported factual claims
- no public API change
```

Weak verifier criteria:

```text
- looks good
- seems reasonable
- is elegant
- feels right
```

## 6. Use tools when the world matters

For software engineers, the best verifier is often not another prompt.

It is:

```text
- typecheck
- unit test
- integration test
- lint
- build
- grep
- git diff
- runtime reproduction
- official docs
- source inspection
```

## 7. Spend compute where mistakes are expensive

Use deeper reasoning for:

```text
- high blast radius
- hard rollback
- security impact
- data migration
- dependency upgrade
- production incident
- unclear ownership
- flaky behaviour
```

Use direct execution for:

```text
- low-risk edits
- obvious typo fixes
- small copy changes
- mechanical changes with tests
```

## 8. Easy, medium, impossible

Before spending more inference effort, classify the task:

```text
Easy:
  model likely knows/derives it directly.
  Use direct answer.

Medium:
  model may solve it with decomposition/checking.
  Use reasoning + verification.

Impossible from context:
  missing facts or underspecified.
  Retrieve, inspect, ask, or state limits.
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
