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

Use agent loop when: **state** + **tools** + **verifiable progress**.

| Good fits | Bad fits |
|---|---|
| Fix bug in existing repo | Broad advice with no concrete target |
| Update code to pass failing test | Opinions or strategy documents |
| Inspect logs, identify failing component | Vague architecture exploration |
| Compare package versions vs. installed | Missing business requirements |
| Run command, read output, decide | Tools cannot observe relevant state |
| Modify config, verify app starts | No reliable check exists |
| Generate code, run tests, repair failures | High cost of wrong action |
| Search codebase before proposing change | Missing permissions |
| Apply small operational change w/ rollback | |

Rule:

```text
If the model can inspect the real state and run a meaningful check, prefer an agent loop.

If it cannot inspect or verify, prefer a bounded answer with assumptions.
```

## The practical split

| Chat | Agent |
|---|---|
| Output is explanation, options, critique, planning | Output must change something and prove it worked |

| Task | Mode | Why |
|---|---|---|
| Explain why this React hook is wrong | Chat | Reasoning over provided code |
| Fix this hook in the repo | Agent | Inspect, edit, test |
| What is a good logging strategy? | Chat | Design judgement |
| Add structured logging to service | Agent | Code changes + verification |
| Why is CI failing? | Agent | Logs, commands, state inspection |
| What does this error usually mean? | Chat | General explanation |
| Upgrade this package safely | Agent | Dependency graph, lockfile, tests |
| Should we use library X? | Chat + retrieval | Current docs, tradeoffs |

## Concrete outcome, scope, and stops

**DO:** Give explicit goal, constraints, and stop conditions.

**DON’T:** Use persona ("world-class engineer. Fix the repo.") — it defines nothing.

**Why:** Scope, checks, risk, and stops must be explicit.

## Inspection before action

**DO:** Require inspection (failing test, implementation, patterns, scripts) before changes.

**DON'T:** "Use your best judgement and patch it."

**Why:** Agents fail by acting on stale assumptions, not observed state.

## Smallest useful check

**DO:** Run one narrow check per change (one unit test, one typecheck target). Escalate only after narrow passes.

**DON'T:** Run full suite after every edit. Don't skip tests ("just explain the fix").

**Why:** Huge checks hide the causal link. Skipping tests converts verification to a guess.

## Explicit results

**DO:** Report files, commands, exact PASS/FAIL, remaining failures, goal completion.

**DON'T:** “Looks good.”

**Why:** “Looks good” is not a verification result.

## Stop conditions

**DO:** Stop on check passes, same failure twice, risky/unrequested next step, or missing state.

**DON'T:** "Keep trying until it works."

**Why:** Unbounded loops → random edits, scope creep, false confidence.

## Tried-and-failed ledger

**DO:** Track failures by path. Don't retry unless new evidence appears.

**DON'T:** Cycle through similar failed actions with different wording.

**Why:** Agents loop on equivalent fixes without detecting it.

## Autonomy by blast radius

| Low risk | Medium risk | High risk |
|---|---|---|
| Read files | Edit source/tests | Delete files |
| Inspect logs | Update config | Update dependencies |
| Run tests | Run package scripts | Rewrite architecture |
| Search code | | Change DB schema |
| Local scratch files | | Run migrations |
| | | Deploy |
| | | Rotate credentials |
| | | Modify prod data |

**Rule:** Low = allow freely. Medium = only in scope. High = require confirmation.

## Loop: inspect → plan → change → check → interpret → iterate → report

1. **Inspect** — Read relevant state before deciding.
2. **Plan** — State smallest plausible change.
3. **Change** — Make one focused edit.
4. **Check** — Run smallest useful verification.
5. **Interpret** — Did result confirm or reject the change?
6. **Iterate** — Only if next attempt is based on new evidence.
7. **Report** — Files changed, checks run, result, remaining risk.

Key: Each reasoning step grounded by observation or check (not pure internal reasoning).

## Verification levels

| Level | Check | Examples |
|---|---|---|
| 0 | Static | Read files, configs, logs |
| 1 | Narrow | One test, one script, one typecheck target |
| 2 | Affected area | Tests for touched package/module |
| 3 | Integration | Service startup, smoke test, API call, dry run |
| 4 | Full safety | Full suite, lint, typecheck, build, security, deploy dry run |

**Rule:** Start at lowest level that can falsify change. Escalate only after narrow passes.

## Required checks by task type

**Code:** Failing test reproduced before fix. Narrow test passes. Typecheck/lint passes. No unrelated files. Diff matches scope.

**Dependencies:** Install completes. Lockfile change expected. Affected tests pass. Breaking changes checked. No unrelated upgrades.

**Config:** Parser accepts change. Local startup works. Generated output inspected. Environment names explicit. Rollback path known.

**Operations:** Inspect state first. Dry-run if available. Apply one change. Verify resulting state. Report exact output. Stop before destructive actions unless approved.

## Autonomy scale

| Level | Capability |
|---|---|
| 0 | Explain (no inspection/action) |
| 1 | Inspect only (read files/logs, report) |
| 2 | Inspect + propose (suggest patch/command) |
| 3 | Local edit + test (edit code, run tests) |
| 4 | Local workflow (edit, test, commit, scripts) |
| 5 | External side effects (APIs, tickets, messages, deploy) |
| 6 | Production autonomy (no per-action approval) |

**Default for teams:** Level 3. Approve: dependency upgrades, file deletion, schema changes, network writes, tickets, messages, deployments, prod data changes.

## Silent failures

Agents fail silently when they produce plausible output without hard checks.

**Common failures:** Wrong file. Symptom not cause. Tests updated to match broken behavior. Failing path skipped. Command claimed without running. Wrong package script. Stderr ignored. Warnings treated as success. Unrelated files changed. Coverage removed instead of fixing. Equivalent fixes looped. Outdated API assumptions. Invented conventions. Partial success.

**Guardrail:** Every claimed success needs corresponding evidence.
- Bad: "The fix works."
- Good: "`pnpm test auth/session.test.ts` passed after the change."

**Evaluation:** Don't assess by explanation quality. Assess by checked task completion.

## Stop conditions

**Stop successfully:**
- Target check passes
- Changed files match scope
- No new relevant failures

**Stop unsuccessfully:**
- Same failure twice after different fixes
- Next fix needs broader refactoring
- Next fix needs dependency upgrades
- Missing credentials/services
- Check is flaky
- Cannot identify smaller next step

**Bad conditions:** Confident. Seems fixed. Tried hard. Good enough.

## Endless loops

**Loop budget:** Max 3 inspect/change/check cycles.

**Novelty rule:** New attempt requires new evidence:
- New error output
- Newly inspected file
- Newly discovered convention
- Different failing test
- Relevant documentation
- Explicit user decision

**Pattern:** Don't repeat an approach that failed the same way unless you have new evidence it should now work.

## Bounded vs. broad tools

| Better | Worse |
|---|---|
| Run this one test file | Look around |
| Search for this symbol | Fix everything |
| Inspect this package script | Clean this up |
| Edit this file only | Improve the repo |
| Check this generated output | Make it production-ready |

**Principle:** Tools are useful when better suited than model alone (calculators for arithmetic, search for facts, APIs for external state). Model’s job: decide when/how to use tool, then incorporate result.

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

## Checklist

**Before accepting:**
- Inspected before editing?
- Only requested scope changed?
- Relevant check run?
- PASS/FAIL explicit?
- Command names included?
- Remaining failures disclosed?
- Broad refactors avoided?
- Dependency drift avoided?
- Stopped instead of looping?
- Final claim supported by evidence?

**Reject:** "This should work." "Fixed conceptually." "Tests should pass." "No changes needed."

**Prefer:** "`pnpm test src/auth/session.test.ts` passed." "Stopped because next step needs dependency upgrade."

## Principles

**1. Tools expose new state, not theatre**
- Good: Read current file. Run failing test. Check installed version. Query API state.
- Bad: Run commands without using output. Search randomly. Inspect many files without narrowing.

**2. One loop reduces one uncertainty**
- Question: Did this change fix the failing test?
- Check: Run the test.
- Decision: Pass → broaden. Fail → inspect output.

**3. Verification beats confidence**
- Passed check = evidence.
- Failed check = evidence.
- Plausible explanation ≠ evidence.

**4. Smaller changes verify better**
- Prefer: One file, one behavior, one test, one dependency, one config key.
- Avoid: Broad cleanup, refactors, style rewrites, unrelated fixes, drive-by upgrades.

**5. Expose control flow**
User should see: state inspected, what changed, check run, result, why stopped. Don't make them infer verification.

**6. Autonomy matches reversibility**
- Easy to reverse → more autonomy.
- Hard to reverse → approval.
- External side effects → explicit approval.
- Production → strict gates.

**7. Precise failure reports beat vague ones**
- Good: `pnpm test …` FAIL. Error: "Expected id 123, got undefined." Changed: `src/file.ts`. Next: Inspect mapper.
- Bad: "Still failing. Will try something else."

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

## Quick reference

- **Agents beat chat:** When they observe real state, act, and verify.
- **Agents fail silently:** When they produce plausible output without hard checks.
- **Safe autonomy:** Increases only with reversibility and verification.
- **Required checks:** Smallest that falsifies change. Broaden only after narrow passes.
- **Stop conditions:** Success, same failure twice, missing state, rising blast radius.
- **Avoid loops:** Loop budget, no-loop ledger, new-evidence requirement.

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
