---
name: improve-skill
description: Audit one Codex skill and return only ranked improvements that materially improve trigger precision, judgment, or reliability. Use for “improve this skill”, “audit this skill”, or `/improve-skill`.
metadata:
  version: 1.0.0
---

# Improve skill

Find one target `SKILL.md` from the supplied path, the current skill, or a
discoverable Codex skill directory. Read its entrypoint and list bundled
resources before loading conditional references.

Assess whether the description triggers on the right intent, the body adds
non-obvious guidance rather than generic instructions, and resources are
discoverable only when needed. Flag deterministic repeated work that belongs in
a script, but do not propose tooling for prose-only guidance.

For every recommendation, cite the exact source line and name the behaviour it
would change. Prefer the smallest correction. If authorized collaboration is
available and the proposal is consequential, use one independent adversarial
pass to try to refute it; otherwise state that it was not independently tested.
Report only improvements that survive that bar.
