# Evidence for the routing rules

Research window 2026-06-04 to 2026-12-04, gathered 2026-12-04. Quotes are
extracts from a fetch summariser, not checked against the raw page. Docs pages
carry no publication date (UNDATED).

| Rule | Source |
|---|---|
| Cost per finished task, not per token | Anthropic cost-optimization guide (claude-api skill, cached 2026-11-03); Laurie Voss, Arize, Aug 2026 — "the cheaper-per-token model was the more expensive model" (arize.com/blog/how-cheap-models-changed-multi-agent-economics) |
| Effort before model; "right context, tried, still fails" → model up | Lydia Hallie, 2026-07-07, claude.com/blog/claude-model-and-effort-level-in-claude-code; Opus 5.5 prompting guide (UNDATED): effort "is the main control" |
| Stronger model can be cheaper on hard multi-step work | Hallie 2026-07-07; Thariq & Cat Wu via simonwillison.net/2026/Jul/21/cat-and-thariq/ |
| Haiku: narrow scoped work, subagent role | Haiku 5.5 launch, 2026-10-07, anthropic.com/claude-haiku-5-5; cost guide: smallest model "not long agentic loops" |
| Sonnet for teammates; `model: haiku` for simple subagents | code.claude.com/docs/en/costs (UNDATED, ~Nov 2026) |
| Delegate rarely; not for a handful of tool calls; low spawn counts | Opus 5 prompting guide (UNDATED); Rahul Garg, martinfowler.com/articles/orchestrator-tax.html, 2026-07-16 |
| Orchestrator pays only with bulk independent work | Anthropic cost guide §2.7; Cursor, cursor.com/blog/agent-swarm-model-economics, 2026-07-20 (merge-conflict spirals at scale) |
| Writes single-threaded | Cognition, 2026-04-22 (before window) |
| Subagents don't inherit skills/history | Garg 2026-07-16; agent-teams docs (UNDATED) |
| No self-verify subagent | Opus 5 prompting guide (UNDATED): "do not use subagents to verify or double-check your own work" |
| Independent review for high stakes, explicit criteria, cap rounds | Agent-teams and workflows docs (UNDATED); Anthropic coordination-patterns post, 2026-04-10: "The verifier is only as good as its criteria" |
| Advisor fit | code.claude.com/docs/en/advisor (UNDATED) |
| Effort calibrated per model | Claude Code model-config docs (UNDATED) |

## Unresolved conflicts

- Reviewer agents: the Opus 5 guide says drop verification subagents; the
  agent-teams and workflows docs promote adversarial reviewers. The skill keeps
  reviewers for high-stakes work only.
- Helper model: costs docs say Sonnet/Haiku helpers; Thariq (Latent Space,
  2026-09-28) says frontier models will be "Pareto dominant over almost
  everything".
- No source compares lower effort, a cheaper model, and an advisor on the
  same tasks. No source gives a numeric "good enough" threshold, a spawn cap
  by task size, or a briefing format.

## Recency check (2026-09-04 onward), 2026-12-04

A second search found no new dated staff or practitioner statements on model
choice. The only recent staff line is Thariq (Latent Space, 2026-09-28):
frontier models "Pareto dominant over almost everything". Boris Cherny has said
(older, undated) he runs Opus for everything because less steering makes it
faster overall. The tie-break was changed to "stronger model at lower effort
first" to match; the speed-bias override is the user's rule (2026-12-04).
Subagent skills: docs say subagents don't inherit skills (list them in
`skills:`); GitHub issues report they can still discover them. Unsettled.
