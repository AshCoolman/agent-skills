---
name: extract-rules
description: Distil durable, repo-specific lessons from the current Codex work into scoped `AGENTS.md` guidance. Use for `/extract-rules`, “capture what we learned”, or “turn this session into a playbook”.
metadata:
  version: 1.0.0
---

# Extract rules

Extract only learnings that were expensive to discover and will change future
work: non-obvious constraints, reliable commands, failure modes, or ownership
boundaries. Do not record generic coding advice, temporary debugging state, or
instructions already enforced elsewhere.

Use the current conversation and observed repository evidence. If historical
session data is not explicitly supplied and cannot be read through an available
supported channel, do not guess at it.

Choose the narrowest `AGENTS.md` that covers the learning: repository root for
repo-wide rules, or a descendant directory for scoped rules. Merge with existing
instructions without replacing human-authored content. Each rule must state the
condition and the action or constraint; group related rules under a concise
heading. Report the file changed and the rules added.
