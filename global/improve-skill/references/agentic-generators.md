# Agentic generators — universal reference

How to build code/file generators that an agent can call **safely and repeatably**.
Language-agnostic. The TypeScript specifics (ts-morph, Plop, fixtures) live in
[agentic-generators-typescript.md](agentic-generators-typescript.md).

## Core rule

The agent chooses **what** to generate. The generator knows **how** to generate
it safely. Don't make the agent open random files, infer conventions, and
hand-edit imports/routes/registries — give it a named generator that does the
deterministic edit and reports exactly what it changed.

A generator is a deterministic compiler, not a chat partner:

```
intent/options → plan → create files → wire (only if needed) → verify → exit PASS/FAIL
```

## Two interfaces, one code path

- **Primary: agent CLI** — explicit flags, JSON output, dry-run plans, no prompts.
- **Secondary: human TUI** — a convenience wrapper over the *same* options, not a
  separate path. It should print the equivalent explicit command so humans learn
  the flags and agents can skip the TUI.

## Agent contract (every generator supports these)

```
--dry-run        plan only, write nothing
--json           machine-readable result
--no-interactive never prompt; fail if a required arg is missing
--force          allow overwrite (default false)
--verify         run lint/typecheck/tests after applying
```

Behaviour rules:

1. Required arg missing + `--no-interactive` → **fail** (don't prompt).
2. Required arg missing + a TTY → show TUI.
3. Never overwrite an existing file unless: generator owns it and it's unchanged,
   `--force` is passed, or it's a safe structured merge.
4. Ambiguous target (e.g. two candidate files to wire) → **fail with the candidate
   list**, don't guess.
5. Source doesn't match the expected shape → **fail**, don't guess.
6. Always emit: files created, files modified, files skipped, verification results.

## Agent-first commands

```
gen list --json              what generators exist
gen describe <name> --json   args, flags, what it touches, idempotency
gen plan <name> ... --json    dry-run a structured plan
gen apply <name> ... --json   apply it
gen verify <name> ... --json  run the generator's checks
```

`describe`/help output is the agent's contract. It must state: required args,
optional flags, allowed shorthand, idempotent yes/no, files it may touch, wiring
operations, whether it edits existing source, verification commands, dry-run
support, examples, and known refusal cases.

## Result shapes

Success:

```json
{ "status": "pass", "generator": "<name>", "dryRun": false,
  "created": [...], "modified": [...], "skipped": [], "warnings": [],
  "verification": [ { "command": "...", "status": "pass" } ] }
```

Failure (machine-actionable — the agent can recover or ask one question):

```json
{ "status": "fail", "generator": "<name>", "reason": "MULTIPLE_TARGETS",
  "message": "Two candidates found. Pass --target.",
  "candidates": [ "a", "b" ], "safeToRetry": true }
```

## Escalation — use the least powerful mechanism that is safe

| Level | Mechanism | Use when |
|---|---|---|
| 1 | Static templates | Creating **new files only** |
| 2 | Template conditionals/partials | New file with optional sections (`--selectors`, `--async`) |
| 3 | Hooks | Lifecycle checks: validate path, detect package manager, ensure dir, run formatter — **no source-syntax knowledge** |
| 4 | Scripts | Project-aware logic: find nearest config, edit JSON/plain config, copy assets — **inspect but no brittle source edits** |
| 5 | AST transforms | Edit existing source: add import/export/route/registry entry, wrap component, remove generated wiring |
| 6 | Codemod across many files | Repeatable migration over the whole project |

Rules of escalation:

- Conditionals (level 2) belong **inside generated files**, never to patch existing
  source. To touch existing source, go to level 5.
- Don't reach for AST editing until you have **repeated evidence** that manual
  wiring is common, brittle, and worth automating. New generators start at level 1–2.
- Regex-editing existing source's imports/routes/registries is the trap — it's
  level-5 work done at level 4. Either the format is genuinely trivial (a flat
  list) or use a real AST tool.

## Maturity labels

State each generator's level so reviewers know its blast radius:

```
1 isolated files only · 2 +conditional sections · 3 +lifecycle hooks
4 +project-aware scripts · 5 +AST wiring · 6 +migration/update support
```

## Shorthand (only for stable, documented parts)

Short codes (e.g. `s`=service, `t`=tests, `x`=barrel/index, `r`=route wiring) are
fine *if*: one convention for "no parts" (essentials-only, or fail — pick one),
`--only` means exactly the named parts with no essentials, and the generator
**always prints the expanded interpretation** so the agent and human see what the
shorthand resolved to. Avoid clever upper/lower-case distinctions.

## Refuse instead of guessing when

- Multiple likely target files exist.
- Target source shape is unsupported (e.g. expected a flat list, found a builder call).
- A generated file exists with user edits.
- An import path can't be resolved.
- Unknown shorthand is requested.
- The package manager / repo shape can't be inferred.
- An AST edit would require changing unrelated code.

A good refusal names what it found, what it expected, and the escape hatch
(`--skip-wire`, `--target <path>`, add a transform).

## Agent usage policy

1. `describe --json` before first use of a generator.
2. `plan --json` before `apply`.
3. Never invoke the TUI; never pass `--force` unless the user asked for overwrite.
4. Don't hand-edit what a generator can wire.
5. On ambiguity, ask for the missing option or pick only on explicit evidence.
6. After apply, run the generator's verification.
7. If the same verification fails twice, stop and inspect — don't loop.
8. Report created/modified/skipped; keep diffs minimal.

## Anti-patterns

- Agent-only source edits when a generator could do it.
- Regex edits to existing source imports/routes/registries.
- Silent overwrites; interactive prompts during agent runs.
- Hidden defaults that drift over time.
- Generators that format but don't verify.
- Project-specific guesses buried inside templates.
