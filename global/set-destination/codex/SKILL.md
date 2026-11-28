---
name: set-destination
description: Define and maintain the concrete happy-path end state of a plan in `specs/DESTINATION.md`. Use for `/set-destination`, “define the end result”, or “what is this project heading toward?”.
metadata:
  version: 1.0.0
---

# Set destination

Turn a plan’s implied outcome into a concrete, externally observable end state:
something a stranger could recognize when the work is complete. It belongs below
the enduring business goal and above implementation tasks.

Derive a draft from the plan and pressure-test it: it must be neither a vague
aspiration nor a task list, must identify a happy path, and must remain stable
until evidence shows it is wrong. Write or update `specs/DESTINATION.md` only
when the user has asked to set the destination; preserve unrelated content.

Use the destination as the pivot gate for future planning: implementation may
change when evidence demands it, but difficulty alone is not a reason to narrow
the outcome. Codex has no equivalent automatic plan-approval hook; check the
artifact when the user asks for planning or progress review instead.
