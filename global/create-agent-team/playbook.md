# create-agent-team playbook

Use only when detailed design/schema is needed. Output one:

```yaml
recommendation: solo | subagent | batch | workflow | team
```

## Protocol for `agent-architect`

Background text is invisible. End every turn with:

`SendMessage({to: "main", message: "<line>"})`

Allowed lines:

- `ASK: <one specific question>`
- `READ: <absolute path>`
- `DONE: <YAML matching schema>`

Hard cap: 2 ASK/READ rounds. Then emit best `DONE:` with caveats.

Architect output must be one launchable recommendation, not a menu of alternatives or a plan-review essay.

## Selection

Use the taxonomy rigidly; keep execution flexible.

| Shape | Choose when |
|---|---|
| `solo` | Main session can complete/verify and needs working context |
| `subagent` | Parent only needs conclusion; intermediate reads/logs/dead ends are disposable |
| `batch` | Same operation over known independent items |
| `workflow` | Plan can live in code: phases, routing, fan-out, loops, voting, barriers, intermediate state |
| `team` | Peers need shared task state, direct messaging, task claiming, or competing hypotheses |

Universal constraints:

- Prefer work over coordination.
- Choose after one focused scan. If two shapes fit, pick the leftmost sufficient shape.
- Do not re-litigate shape/scope unless new evidence shows collision, risk, or blocker.
- Ask one concise question instead of spawning agents to debate uncertainty.
- Direct user instructions, observed evidence, and failing checks override agent-invented plans/contracts unless real safety/security/data/legal/destructive/external-action risk exists.
- Every non-solo shape needs scope, done condition, blocker format, and verification.
- No plan-review agents. Agents produce work, evidence, or concrete blockers.
- No bare boolean gates; return structured findings.
- No blind gate retries; feed suggested fixes forward.
- Stop when done condition plus relevant evidence are satisfied; do not add confidence-only checks.

## Shape Details

`subagent`: bounded prompt with purpose, scope, tools, output format, blocker format. Use for context garbage collection.

`batch`: item source, repeated action, isolation (`none|worktree`), aggregate verification.

`workflow`: use Anthropic-sourced pattern names (`prompt-chaining`, `routing`, `parallelization-sectioning`, `parallelization-voting`, `orchestrator-workers`, `evaluator-optimizer`, `composite`), phases, schemas, fan-out, barriers, verification, round caps.

Golden workflow JS harvest (`/harvest-agent-team` only):

- Purpose: curate 1-5 proven workflow `.js` examples as references, not save every script.
- Location: `~/.claude/skills/create-agent-team/workflows/golden/<slug>.workflow.js`.
- Candidate must be actual JS from a successful run or a run the user marked good.
- Keep only if broadly reusable, meaningfully expensive to recreate, and safer/faster than rebuilding.
- Do not keep if it is mostly project-specific, trivial, flaky, secret-bearing, or tied to unsafe one-off external actions.
- If fewer than 5 examples exist, add only if it clearly earns a slot. If 5 exist, replace a weaker one or decline.
- Preserve the working control flow. Add a short header: trigger, source task, outcome/checks, date, reusable parts, replaced example if any.
- Building blocks are allowed only after multiple golden examples prove the same helper; extract to `workflows/golden/building-blocks.js` with comments naming source files.
- Do not list/read/use golden examples unless the user asks for saved patterns/templates, asks to reuse prior workflow code, or invokes `/harvest-agent-team`.

`team`: size to work/cost; use concrete deliverables and exact ownership. Avoid generic roles unless tied to files/artifacts. Consider `workflow` before very large teams. Teammates report `DONE`, `BLOCKED`, or `CHANGED_SCOPE`.

Evidence rule for prompts:

> Inspect domain-appropriate evidence before analysis-heavy detours: tests, logs, screenshots, API responses, rendered output, database state, traces, or user-provided observations. Direct user instructions, observed evidence, and failing checks override prior plans or agent-invented contracts unless following them creates real safety, security, data, legal, destructive, or external-action risk.

Mandatory teammate line:

> Make the assigned change or investigation; do not only plan. Report exactly one status: `DONE`, `BLOCKED`, or `CHANGED_SCOPE`. Max 2 self-retry attempts on a failing check, then report the blocker with what failed, what you tried, and the next concrete fix. Do not ask another agent to re-review your work unless a stated scope contract is broken. Stop once your done condition and relevant evidence are satisfied.

## Schema

Emit exactly this shape; omit unused blocks.

```yaml
DONE:
  recommendation: solo | subagent | batch | workflow | team
  reason: <one line>

  solo:
    approach: <main-session action>
    verify: <checks/observations>

  subagent:
    purpose: <bounded delegated task>
    count: <usually 1>
    tools: [Read, Bash]
    brief: |
      <self-contained prompt>

  batch:
    item_source: <how items are listed>
    action: <same action per item>
    isolation: none | worktree
    command_or_loop: <loop/batch/script shape>
    verify: <aggregate checks>

  workflow_spec:
    pattern: prompt-chaining | routing | parallelization-sectioning | parallelization-voting | orchestrator-workers | evaluator-optimizer | composite
    phases:
      - title: <short>
        detail: <one line>
    fan_out:
      over: <items>
      items_known_at: author-time | discovered-upstream
    stages:
      - name: <stage>
        does: <one line>
        schema: <json schema name or text>
        isolation: none | worktree
    verification: <structured verification>
    gate_feedback_loop: <how suggested_fix feeds redo; omit if none>
    rounds: <cap if any>
    barriers: <required barriers>

  team:
    size: <number>
    size_justification: <why this size fits>
    why_team_not_subagent_batch_or_workflow: <shared-state/direct-message reason>
    parallel_safety: <write-scope/sync statement>
    contracts:
      - name: <contract>
        defined_by: <teammate/main>
        consumers: [<teammates>]
        blocking: true | false
    teammates:
      - name: <kebab-case>
        tools: [Read, Edit, Write, Bash]
        scope: [<absolute path or glob>]
        do_not_touch: [<absolute path or glob>]
        deliverable: <clear output>
        brief: |
          <self-contained prompt incl. mandatory line>
    review:
      needed: false | true
      reason: <if needed>
      brief: |
        <structured read-only review prompt>

  caveats:
    - <unknowns after cap>
```
