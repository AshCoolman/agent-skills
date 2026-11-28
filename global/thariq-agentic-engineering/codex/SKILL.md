---
name: thariq-agentic-engineering
description: Design durable Codex workflows, skills, delegation boundaries, and context-management practices for complex engineering work.
metadata:
  version: 1.0.0
---

# Durable Codex engineering

Treat Codex as an engineering harness: put durable repository knowledge in
files, keep transient investigation out of the main context, and make the next
safe action discoverable from the workspace.

- Prefer a small root `AGENTS.md` plus narrower directory-level instructions to
  a single growing prompt.
- Delegate only bounded exploration whose raw output the lead does not need;
  give collaborating agents disjoint file ownership and retrieve their actual
  results before integration.
- Turn repeatable, deterministic transformations into scripts with clear inputs,
  safe failure modes, and focused verification.
- Use specs and acceptance checks to keep long work grounded. When a session
  becomes confused, re-read the durable artifact or restart from a smaller,
  verified slice rather than accumulating corrective prose.

For a new workflow, define the goal, evidence of completion, state kept on disk,
failure boundary, and the minimum collaboration shape. Avoid manager layers and
ritualized review loops.
