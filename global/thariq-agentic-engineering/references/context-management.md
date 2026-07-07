# Context Management

## Mental model

Every turn adds weight.

Context is not free. More context can mean:

- stale facts remain visible
- failed attempts distract the model
- old constraints compete with new constraints
- tool output crowds out decisions
- the model optimizes for the transcript, not the current task

## Preferred actions

### Start clean for unrelated work

Use `/clear` when the next task is materially different.

Carry forward a short brief:

- current goal
- relevant decisions
- files changed
- validation state
- known gotchas
- exact next step

### Rewind bad branches

If the agent went down a wrong path, prefer `/rewind` over correcting repeatedly.

Bad:

```text
No, not that.
No, you misunderstood.
Actually revert that and try this.
```

Better:

```text
/rewind to before the bad assumption
New prompt with corrected constraint.
```

Reason: failed attempts remain context unless removed.

### Compact deliberately

Use `/compact` when the session still has one coherent task but tool noise is accumulating.

A good compaction preserves:

- goal
- constraints
- architectural decisions
- unresolved bugs
- touched files
- validation commands
- failed approaches only if they prevent repeat mistakes

A bad compaction preserves:

- raw logs
- huge diffs
- repeated explanations
- stale assumptions
- obsolete plans

### Use subagents for exploratory reads

Delegate when work requires many file reads, logs, searches, or comparisons, and only the conclusion matters.

Good subagent tasks:

- inspect test failures
- compare alternatives
- audit a folder
- summarize logs
- inspect unfamiliar package structure
- produce a risk list

Bad subagent tasks:

- core implementation requiring tight human steering
- tasks needing access to unresolved user intent
- hidden stateful decisions

## Context hygiene protocol

Before long work:

1. Write a small `PLAN.md`.
2. Write assumptions explicitly.
3. Ask only non-obvious blocking questions.
4. Create a validation command.
5. Use subagents for noisy exploration.
6. Keep the main session focused on decisions.

During long work:

1. Summarize changed facts into files.
2. Delete or ignore obsolete plans.
3. Rewind bad branches.
4. Compact before degradation.
5. Clear between phases if the goal changes.

After work:

1. Record final decisions.
2. Record validation result.
3. Record gotchas found.
4. Suggest adding stable learnings to `CLAUDE.md` or a skill only if reusable.

## Recovery prompt

Use this when a session feels degraded:

```text
We may have context rot. Stop implementation. Summarize only:
1. current goal
2. confirmed decisions
3. files changed
4. validation status
5. failed approaches to avoid
6. next smallest safe step

Do not add new ideas.
```

Then start a new session with that summary.
