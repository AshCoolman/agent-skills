# Tool use, agents, and verification loops

## Question

```text
When should the model act, check, and iterate instead of just answer?
```

## Core principle

```text
Use an agent loop when correctness depends on observing external state.

Do not ask the model to guess what it could inspect.
Do not ask the model to claim success without running a check.
Do not ask the model to continue indefinitely after repeated failure.
```

For code and operations, the useful pattern is:

```text
inspect → change → test → report
```

Not:

```text
think → answer confidently
```

ReAct improved results by interleaving reasoning with actions against an environment. Toolformer showed tool calls help where external tools beat pure language modelling. SWE-bench evaluates agents on modifying real repositories and passing tests, not explaining a fix.

Sources:

- ReAct: Synergizing Reasoning and Acting in Language Models  
  https://arxiv.org/abs/2210.03629
- Toolformer: Language Models Can Teach Themselves to Use Tools  
  https://arxiv.org/abs/2302.04761
- SWE-bench  
  https://www.swebench.com/
- SWE-bench GitHub repo  
  https://github.com/swe-bench/SWE-bench
- SWE-bench Verified  
  https://openai.com/index/introducing-swe-bench-verified/
- Evaluation and Benchmarking of LLM Agents: A Survey  
  https://arxiv.org/abs/2507.21504
- A Survey on the Applications of LLM-Based Agents  
  https://arxiv.org/abs/2406.05804
- τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains  
  https://arxiv.org/abs/2406.12045

## When agents beat chat

Use an agent loop when the task has **state**, **tools**, and **verifiable progress**.

Good fits:

```text
- fix a bug in an existing repo
- update code to satisfy a failing test
- inspect logs and identify the failing component
- compare package versions against installed state
- run a command, read the output, then decide
- modify config and verify the app still starts
- generate code, run tests, then repair failures
- search a codebase before proposing a change
- apply a small operational change with rollback criteria
```

Bad fits:

```text
- broad advice with no concrete target
- opinions or strategy documents
- vague architecture exploration
- missing business requirements
- tasks where tools cannot observe the relevant state
- tasks where no reliable check exists
- tasks where the cost of a wrong action is high
- tasks requiring permissions the agent does not have
```

Rule:

```text
If the model can inspect the real state and run a meaningful check, prefer an agent loop.

If it cannot inspect or verify, prefer a bounded answer with assumptions.
```

## The practical split

```text
Chat mode:
Use when the output is mainly explanation, options, critique, or planning.

Agent mode:
Use when the output must change something and prove the change worked.
```

Examples:

| Task | Better mode | Reason |
|---|---:|---|
| “Explain why this React hook is wrong” | Chat | Reasoning over provided code may be enough |
| “Fix this hook in the repo” | Agent | Needs inspection, edit, tests |
| “What is a good logging strategy?” | Chat | Mostly design judgement |
| “Add structured logging to this service” | Agent | Needs code changes and verification |
| “Why is CI failing?” | Agent | Needs logs, commands, state inspection |
| “What does this error usually mean?” | Chat | General explanation may be enough |
| “Upgrade this package safely” | Agent | Needs dependency graph, lockfile, tests |
| “Should we use library X?” | Chat + retrieval | Needs current docs and tradeoff analysis |

## DO / DON'T

| Rule | DO | DON'T |
|---|---|---|
| Concrete outcome | State goal, constraints, loop, and report format explicitly. Persona alone doesn't define scope, checks, risk, or stop conditions. | `You are a world-class engineer. Fix the repo.` |
| Mandatory inspection | Inspect the failing test, implementation, nearby patterns, and package scripts before changing code — agents often fail by acting from stale assumptions instead of observed state. | `Use your best judgement and patch it.` |
| Smallest useful check | Run the smallest command that can falsify the fix (one unit test, one typecheck target); escalate to the full suite only after that passes. | `Run all checks after every edit` (slow, hides cause/effect) or `Do not run tests, just explain the fix` (turns a verifiable task into a guess). |
| PASS/FAIL reporting | Report files changed, commands run, exact PASS/FAIL, remaining failures, completion status. | `Tell me when it looks good.` — "looks good" is not a verification result. |
| Stop conditions | Stop when the check passes, the same failure repeats twice, the next step needs a risky/unrequested change, or required state is missing. | `Keep trying until it works.` — unbounded loops cause random edits, scope creep, false confidence. |
| No-loop ledger | Track tried approaches and their outcomes; don't repeat a failed path without new evidence. | `Try another fix.` — agents cycle through similarly-failed actions with different wording. |

Blast-radius limits:

```text
Low risk:    read files, inspect logs, run tests, search code, scratch files
Medium risk: edit source/tests, update config, run package scripts
High risk:   delete files, update dependencies, rewrite architecture,
             change DB schema, run migrations, deploy, rotate credentials,
             modify production data
```

Prompt rule: allow low-risk freely, medium-risk only inside stated scope, require confirmation for high-risk.

## Recommended loop

```text
1. Inspect
   Read the relevant state before deciding.

2. Plan briefly
   State the smallest plausible change.

3. Change
   Make one focused edit.

4. Check
   Run the smallest useful verification.

5. Interpret
   Decide whether the result confirms or rejects the change.

6. Iterate
   Continue only if the next attempt is based on new evidence.

7. Report
   Give files changed, checks run, result, and remaining risk.
```

What matters is not that the model "reasons more" — it's that each reasoning step is grounded by an observation or a check. ReAct's central pattern: interleave reasoning traces with actions, so the model updates its plan from environment feedback rather than a purely internal chain.

## Verification levels

Use the cheapest check that can catch the likely failure.

```text
Level 0 — Static inspection
Read files, configs, docs, logs.

Level 1 — Narrow executable check
Run one test, one script, one repro, one typecheck target.

Level 2 — Affected-area check
Run tests for the touched package/module.

Level 3 — Integration check
Run service startup, browser smoke test, API call, migration dry run.

Level 4 — Full safety check
Run full test suite, lint, typecheck, build, security scan, deployment dry run.
```

Default rule:

```text
Start at the lowest level that can falsify the change.
Escalate only after the narrower check passes.
```

## What checks should be required?

For code:

```text
- failing test reproduced before fix, when possible
- narrow test passes after fix
- relevant typecheck passes
- relevant lint passes if the repo uses lint gates
- no unrelated files changed
- diff reviewed against stated scope
```

For dependency changes:

```text
- package manager install completes
- lockfile change is expected
- affected tests pass
- changelog or migration notes checked for breaking changes
- no unrelated package upgrades included
```

For config changes:

```text
- config parser accepts the change
- local startup works, if available
- generated output is inspected
- affected environment names are explicit
- rollback path is known
```

For operations:

```text
- inspect current state first
- dry-run if available
- apply one change
- verify resulting state
- report exact command output or status
- stop before destructive actions unless explicitly approved
```

## How much autonomy is safe?

Use this scale.

```text
0 — Answer only
The model explains. It does not inspect or act.

1 — Inspect only
The model reads files/logs/state and reports findings.

2 — Inspect + propose
The model inspects, then proposes a patch or command.

3 — Local edit + local check
The model edits local code and runs tests.

4 — Local workflow
The model can edit, test, commit, generate artifacts, or run local scripts.

5 — External side effects
The model can call APIs, modify tickets, send messages, deploy, migrate, or delete.

6 — Production autonomy
The model acts in production without per-action approval.
```

Recommended default for software teams:

```text
Default: Level 3
Allow local edits and local checks.

Require approval for:
- dependency upgrades
- deleting files
- schema changes
- networked writes
- ticket updates
- sending messages
- deployments
- production data changes
```

## When agents fail silently

Agents fail silently when the task lets them produce a plausible story without a hard check.

Common silent failures:

```text
- edits the wrong file
- fixes a symptom, not the cause
- updates tests to match broken behavior
- skips the failing path
- claims a command passed without running it
- runs the wrong package script
- ignores stderr
- treats warnings as success
- changes unrelated files
- removes coverage instead of fixing behavior
- loops over equivalent fixes
- uses outdated API assumptions
- invents project conventions
- stops after partial success
```

Guardrail:

```text
Every claimed success needs a corresponding observation.

Claim:
"The fix works."

Required evidence:
"`pnpm test auth/session.test.ts` passed after the change."
```

Agent evaluation surveys note real-world agent evaluation is harder than single-response evaluation: agents must be measured across behavior, capabilities, reliability, safety, interaction mode, metrics, tooling, and long-horizon workflows. In practice: don't evaluate an agent by how good its explanation sounds — evaluate by checked task completion.

## Design stop conditions

Good stop conditions are concrete.

```text
Stop successfully when:
- the target check passes
- changed files match the requested scope
- no new relevant failures appear

Stop unsuccessfully when:
- the same failure appears twice after different fixes
- the next fix would require broader refactoring
- the next fix would require dependency upgrades
- required credentials/services are unavailable
- the check is flaky and cannot prove the result
- the agent cannot identify a smaller next step
```

Bad stop conditions:

```text
- stop when you are confident
- stop when it seems fixed
- stop after trying hard
- stop when the answer is good enough
```

## Avoid endless loops

Use a loop budget and a novelty rule.

```text
Loop budget:
Maximum 3 inspect/change/check cycles.

Novelty rule:
A new attempt must be based on new evidence:
- new error output
- newly inspected file
- newly discovered convention
- different failing test
- relevant documentation
- explicit user decision
```

Prompt pattern:

```text
Do not repeat an approach that produced the same failure unless you have new evidence explaining why it should now work.
```

## Prefer bounded tools over broad tools

Better:

```text
- run this one test file
- search for this symbol
- inspect this package script
- edit this file only
- check this generated output
```

Worse:

```text
- look around
- fix everything
- clean this up
- improve the repo
- make it production-ready
```

Toolformer-style results back the general principle: tools help when better suited than the model itself — calculators for arithmetic, search for facts, APIs for external state, interpreters for code execution. The model's job is deciding when/how to use the tool, then incorporating the result.

## Agent prompt template: code fix

```text
Goal:
<one concrete outcome>

Scope:
- You may change: <files/directories>
- You must not change: <files/directories/dependencies/APIs>

Constraints:
- Make the smallest change that can satisfy the goal.
- Do not refactor unrelated code.
- Do not update dependencies unless explicitly required.
- Do not change tests unless the test is demonstrably wrong.
- Preserve existing style and patterns.

Loop:
1. Inspect the failing behavior and relevant code.
2. Reproduce the failure if possible.
3. Identify the smallest likely cause.
4. Make one focused change.
5. Run the smallest useful check.
6. If it fails, inspect the new output before editing again.
7. Stop after two failed attempts with the same failure unless new evidence appears.

Report:
- Root cause found
- Files changed
- Commands run
- PASS/FAIL for each command
- Remaining risk or unresolved failure
```

## Agent prompt template: dependency upgrade

```text
Goal:
Upgrade <package> from <old version> to <target version> safely.

Scope:
- Change only dependency metadata, lockfile, and required compatibility fixes.
- Do not upgrade unrelated packages.
- Do not perform broad refactors.

Loop:
1. Inspect current package manager, lockfile, and installed version.
2. Check official release notes or migration docs for breaking changes.
3. Apply the smallest version change.
4. Install with the repo’s package manager.
5. Run the narrowest affected tests.
6. Run typecheck/build if relevant.
7. Stop if the upgrade requires unrelated migrations.

Report:
- Version before/after
- Files changed
- Breaking changes found
- Commands run
- PASS/FAIL
- Any manual follow-up required
```

## Agent prompt template: CI failure

```text
Goal:
Find the cause of the CI failure and propose or apply the smallest fix.

Loop:
1. Inspect the failing job and exact failing command.
2. Identify whether failure is test, typecheck, lint, build, environment, dependency, or infrastructure.
3. Reproduce locally if possible.
4. Inspect only the files relevant to the failure.
5. Apply one focused fix if the cause is clear.
6. Run the smallest equivalent local check.
7. Stop if reproduction requires unavailable CI-only state.

Report:
- Failing job/command
- Error signature
- Likely cause
- Fix applied or proposed
- Local verification result
- Remaining CI-only uncertainty
```

## Agent prompt template: operational change

```text
Goal:
<one operational outcome>

Safety:
- Inspect current state before changing anything.
- Prefer dry-run.
- Make one change at a time.
- Do not delete, deploy, migrate, rotate, or overwrite without explicit approval.
- Stop if observed state differs from assumptions.

Loop:
1. Inspect current state.
2. Show intended command/change.
3. Run dry-run if available.
4. Apply the smallest change.
5. Verify resulting state.
6. Report exact result.

Stop when:
- desired state is verified, or
- verification fails, or
- next step has higher blast radius than approved.
```

## Agent prompt template: investigation only

```text
Goal:
Investigate <problem>. Do not change files.

Allowed:
- read files
- search code
- inspect logs
- run read-only commands

Not allowed:
- edit files
- install packages
- delete files
- call external write APIs

Report:
- what was inspected
- strongest evidence found
- likely cause
- confidence level
- recommended next smallest action
```

## Review checklist for agent outputs

Before accepting an agent’s result, check:

```text
- Did it inspect before editing?
- Did it change only requested scope?
- Did it run a relevant check?
- Is PASS/FAIL explicit?
- Are command names included?
- Are remaining failures disclosed?
- Did it avoid broad refactors?
- Did it avoid dependency drift?
- Did it stop instead of looping?
- Is the final claim supported by evidence?
```

Reject outputs like:

```text
- "This should work now."
- "The issue is fixed conceptually."
- "I updated the implementation accordingly."
- "Tests should pass."
- "No further changes are needed."
```

Prefer outputs like:

```text
- "`pnpm test src/auth/session.test.ts` passed."
- "`pnpm typecheck` still fails in unrelated package `admin-ui`."
- "Changed only `src/auth/session.ts`."
- "Stopped because the next step requires a dependency upgrade."
```

## Evergreen principles

### 1. Tools are for state, not theatre

Use tools when they expose information the model does not already have.

```text
Good tool use:
- read the current file
- run the failing test
- inspect package scripts
- check installed version
- query current API state

Bad tool use:
- run commands without using the output
- search randomly
- inspect many files without narrowing
- use tools to create an illusion of diligence
```

### 2. One loop should reduce uncertainty

Each loop should answer a specific question.

```text
Question:
Did this change fix the failing parser test?

Check:
Run the parser test.

Decision:
Pass → broaden checks.
Fail → inspect failure output.
```

If a loop does not reduce uncertainty, stop or change strategy.

### 3. Verification beats confidence

```text
Confidence is not evidence.
A passed check is evidence.
A failed check is evidence.
A plausible explanation is not evidence.
```

### 4. Smaller changes make better agents

Small edits are easier to verify.

```text
Prefer:
- one file
- one behavior
- one failing test
- one dependency
- one config key

Avoid:
- broad cleanup
- opportunistic refactors
- style rewrites
- unrelated fixes
- drive-by dependency upgrades
```

### 5. The agent should expose its control flow

The user should be able to see:

```text
- what state was inspected
- what changed
- what check was run
- what result happened
- why the loop stopped
```

Do not require the user to infer whether the agent actually verified the work.

### 6. Autonomy should match reversibility

```text
Easy to reverse → more autonomy is acceptable.
Hard to reverse → require approval.
External side effects → require explicit approval.
Production changes → require strict gates.
```

### 7. Failure is useful if it is precise

A failed check is not bad agent work. A vague failure report is bad agent work.

Good failure report:

```text
Result:
FAIL

Command:
pnpm test src/auth/session.test.ts

Error:
Expected user id "123", received undefined.

What changed:
src/auth/session.ts

Interpretation:
The token is decoded, but the user id is not mapped into the session object.

Next smallest action:
Inspect the mapper used by `createSession`.
```

Bad failure report:

```text
Still failing. I will try something else.
```

## Practical team rules

```text
1. Default coding agents to inspect → change → test → report.

2. Require exact commands and PASS/FAIL results.

3. Forbid broad refactors unless the task is explicitly a refactor.

4. Require smallest useful checks before full-suite checks.

5. Require stop conditions in any prompt that permits iteration.

6. Require approval for high-blast-radius actions.

7. Treat unchecked success claims as incomplete work.

8. Prefer repo conventions over model preferences.

9. Prefer current tool/docs output over model memory.

10. Stop after repeated same-shape failure unless new evidence appears.
```

## Minimal agent instruction

```text
Use a controlled loop:

1. Inspect relevant state.
2. Make the smallest necessary change.
3. Run the smallest useful check.
4. Report exact PASS/FAIL.
5. Stop after two repeated failures unless there is new evidence.

Do not refactor unrelated code.
Do not claim success without a check.
Do not perform high-risk actions without approval.
```

## Strong agent instruction

```text
Goal:
<one concrete outcome>

Rules:
- Inspect before editing.
- Prefer existing project patterns.
- Make the smallest change.
- Do not refactor unrelated code.
- Do not update dependencies unless explicitly required.
- Do not change tests unless the test is demonstrably wrong.
- Run the smallest useful check after each change.
- Treat command output as evidence.
- Stop after two same-shape failures unless new evidence appears.
- Ask before destructive, external, or production-impacting actions.

Report:
- files inspected
- files changed
- commands run
- PASS/FAIL results
- unresolved risks
- reason for stopping
```

## What this clarifies

```text
When agents beat chat:
When they can observe real state, act on it, and verify the result.

When agents fail silently:
When they can produce plausible output without hard checks.

How much autonomy is safe:
Autonomy should increase only as reversibility increases and verification improves.

What checks should be required:
The smallest check that can falsify the change, followed by broader checks only after narrow success.

How to design stop conditions:
Stop on success, repeated same-shape failure, missing state, or rising blast radius.

How to avoid endless loops:
Use a loop budget, a no-loop ledger, and a requirement for new evidence before another attempt.
```

## Source anchors

- ReAct: interleaves reasoning and acting so the model can update plans from tool/environment feedback rather than only continue internal reasoning.  
  https://arxiv.org/abs/2210.03629

- Toolformer: shows the value of external tools for tasks where simpler systems outperform pure language modelling, such as arithmetic, factual lookup, translation, search, and calendar-style operations.  
  https://arxiv.org/abs/2302.04761

- SWE-bench: evaluates models on real GitHub issues by requiring patches against real repositories, making executable verification central rather than optional.  
  https://www.swebench.com/  
  https://github.com/swe-bench/SWE-bench

- SWE-bench Verified: uses a human-filtered subset of 500 instances to make the benchmark more reliable for evaluating real-world software issue resolution.  
  https://openai.com/index/introducing-swe-bench-verified/

- Evaluation and Benchmarking of LLM Agents: A Survey: frames agent evaluation across behavior, capabilities, reliability, safety, interaction process, datasets, metrics, and tooling; this supports evaluating loops, not just final answers.  
  https://arxiv.org/abs/2507.21504

- A Survey on the Applications of LLM-Based Agents: identifies tool use, planning, and feedback learning as prominent agent patterns. The practical engineering version is controlled tool use plus bounded feedback loops.  
  https://arxiv.org/abs/2406.05804

- τ-bench: evaluates agents in multi-turn tool/user interaction domains, highlighting that real deployment requires following policies, using tools, and handling dynamic user interaction, not just producing a single correct answer.  
  https://arxiv.org/abs/2406.12045
