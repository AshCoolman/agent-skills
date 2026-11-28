---
name: challenge
description: Run one bounded adversarial review round on a task, plan, design, or claim, then verify the lead’s interpretation with the same Codex collaborator. Use for `/challenge`, “challenge this”, or “red-team this”.
metadata:
  version: 1.0.0
---

# Challenge

Frame the target and what good means in one or two lines. Delegate one
adversarial review only when current instructions permit collaboration; otherwise
perform the adversarial pass yourself and label that limitation.

The adversary’s job is to identify concrete, load-bearing reasons the target may
fail, not to improve it. The lead then interprets each objection: right, partly
right, or wrong; its impact; and the chosen response.

When a direct follow-up channel is available, send that interpretation back to
the same collaborator exactly once. It must verdict each objection as `aligned`,
`misread`, or `unaddressed`. Do not start a third round. If the channel is
unavailable, report that the confirmation pass could not be performed rather
than inventing it.

Finish with the disposition of every objection and any open decision. Prefer
load-bearing failures over style nits.
