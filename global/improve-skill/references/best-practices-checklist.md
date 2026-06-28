# Skill-authoring checklist — the two sources, crushed

The rules `improve-skill` audits against, with provenance. Load when running an
audit. Two sources:

- **DB** = don't-babysit best practices
  (github.com/shanraisshan/claude-code-best-practice). This source is a **table of
  one-line tips attributed to tweets** (not a numbered spec). Axis-A entries below
  are those tips, quoted verbatim with their author handle. Do NOT cite them as
  spec clauses or invent section numbers — they are practitioner tips, weight them
  as such.
- **AD** = Anthropic skills docs (code.claude.com/docs/en/skills) and the
  "Equipping agents with Agent Skills" engineering post. This is the official spec;
  its quotes below are verbatim from the docs.

## Axis A — let the agent run unbabysat (DB tips)

Verbatim tip + handle. Treat as well-sourced practitioner guidance, not spec.

| # | Rule | Verbatim DB tip (attribution) | What to flag in a SKILL.md |
|---|---|---|---|
| A1 | Give goals, not steps | "don't railroad Claude in skills — give goals and constraints, not prescriptive step-by-step instructions" (@trq212) | Prose that scripts every move; over-specified procedures that remove agent judgement |
| A2 | Offload to subagents, keep context clean | "say 'use subagents' to throw more compute at a problem — offload tasks to keep your main context clean" (@bcherny) | "ask the user to confirm", "have an agent review the plan", re-validation loops, polling |
| A3 | Trigger on intent, not summary | "skill description field is a trigger, not a summary — write it for the model ('when should I fire?')" (@trq212) | A description that describes the skill instead of stating its firing conditions |
| A4 | Don't state the obvious | "don't state the obvious in skills — focus on what pushes Claude out of its default behavior" (@trq212) | Lines restating default behaviour (e.g. "read the file before editing") |
| A5 | Dynamic output, not narration | "embed !command in SKILL.md to inject dynamic shell output into the prompt — Claude runs it on invocation" (@lydiahallie) | Manual "run X then read the output" where a bundled script / `!cmd` injection fits |
| A6 | Fork for isolation | "use [context: fork] to run a skill in an isolated subagent — main context only sees the final result" (@lydiahallie) | A **task-type** skill with noisy intermediate work that should be `context: fork` but isn't — NOT guideline skills (see B6 caveat) |

## Axis B — Anthropic skill-authoring rules (AD)

| # | Rule | Source quote / basis | What to flag |
|---|---|---|---|
| B1 | Description ≤ 1,536 chars, key use first | "the combined `description` and `when_to_use` text is truncated at 1,536 characters in the skill listing" (AD frontmatter ref) | Over-long description; firing condition buried after a long preamble |
| B2 | Body under 500 lines, concise | "Keep `SKILL.md` under 500 lines"; "every line is a recurring token cost. State what to do rather than narrating how or why" (AD) | Bloated body; narration of rationale; content that stays in context every turn |
| B3 | Progressive disclosure | "When the SKILL.md file becomes unwieldy, split its content into separate files and reference them"; "Reference these files from your `SKILL.md` so Claude knows what they contain and when to load them" (AD) | Large reference/API/example blocks inlined; referenced files with no "load when X" cue |
| B4 | Scripts for deterministic work | "operations [that] are better suited for traditional code execution"; "the deterministic reliability that only code can provide"; "be clear whether Claude should run scripts directly or read them into context" (AD) | Prose doing sort/parse/validate/repeated-edit work code should do; unclear run-vs-read intent |
| B5 | Naming/description precision | "Claude will use these when deciding whether to trigger the skill" (AD) | Vague name; description that won't reliably distinguish fire/skip |
| B6 | Frontmatter hygiene | AD frontmatter reference (`name`, `context: fork`, `disable-model-invocation`, `allowed-tools`); docs caveat: `context: fork` "only makes sense for skills with explicit instructions" — a guidelines skill that "returns without meaningful output" should NOT fork | Missing `name`; manual-only workflow without `disable-model-invocation`; missing fork only on **task-type** skills with noisy intermediate work — never recommend fork onto a pure-guideline skill |
| B7 | Trust the source | "installing skills from untrusted sources without thorough auditing" is an anti-pattern (AD) | A skill that runs unvetted external code/scripts without saying so |

## How to apply

1. Each finding cites a row (A1–A6, B1–B7) and quotes the offending skill line.
2. A finding with no quoted line and no cited row is taste, not a finding — drop it.
3. The most common real wins: B2 (cut narration), A1/A4 (stop over-specifying and
   restating defaults), B3/B4 (move bulk + deterministic work out of the body).
4. Rank by behaviour-impact, not by count. Two real changes beat ten cosmetic ones.
