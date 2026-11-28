---
name: autonomous-loop
description: Run autonomously toward a stated goal until it is verified, the agreed budget is exhausted, or a genuine blocker remains. Use for “don’t stop until it’s done”, “run autonomously”, or `/autonomous-loop`.
metadata:
  version: 1.0.0
---

# Autonomous loop

Set a concrete goal, a checkable done condition, and a budget. If no goal can be
derived from the request, `specs/DESTINATION.md`, or the current work, ask once
and stop.

Work in the largest end-to-end slice that advances the goal. Run the done check
after every slice; its actual output, not a progress narrative, determines the
next action. Do not narrow the goal, weaken the check, or discard a requirement
just to make a round pass.

Choose solo work unless a bounded, file-disjoint task benefits from authorized
delegation. When collaboration is available, retrieve each result before using
it; a completion notification is not evidence. Keep the lead responsible for
integration and verification.

Only stop for a missing credential/access, an external or irreversible action
requiring approval, a security constraint, an invalidated goal, or the budget.
At the end of each round record what changed, what the done check returned, and
the next concrete action. On exit, state the exit reason, remaining work, and
any consequential decision made on the user’s behalf.
