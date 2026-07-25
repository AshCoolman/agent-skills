---
name: challenge
author: Ash Coolman
version: 1.1.0
description: "One bounded adversarial round-trip on a task, plan, design, or claim: a subagent attacks it; YOU (the asker) interpret each objection and decide what to do; you then send that interpretation back to the SAME agent exactly once, and it verdicts each response aligned, misread, or unaddressed. Attack → you interpret → one confirmation pass — then stop. Fires on '/challenge', 'challenge this', 'red-team this', 'have an adversary attack my plan', 'poke holes then check I understood', 'push back on this and confirm I got it'. SKIP: open-ended interview stress-testing (use grill-me / grill-with-docs); auditing a plan's load-bearing claims against evidence (use assess-plan); ordinary code review (use code-review-and-quality); endless back-and-forth debate — challenge is ONE round-trip, not a loop."
argument-hint: "[the task, plan, design, or claim to challenge — defaults to the current plan/diff/topic under discussion]"
user-invocable: true
disable-model-invocation: false
---

# Skill: challenge

Get one hard adversarial pass, interpret it yourself, and confirm your reading landed — then stop. The value is the **round-trip**, not the argument: a fire-and-forget adversary leaves you guessing whether you understood it; an adversary you argue with forever burns tokens relitigating. Exactly one loop: it attacks, **you** (the calling agent, on the user's behalf) adjudicate, it confirms once that you read it right.

## The shape (do not add rounds)

1. **Frame the target.** State in one or two lines what is being challenged and what "good" looks like — the task, plan, design, or claim, plus its intended outcome. If the user didn't name a target, default to the plan / diff / topic currently under discussion; if that's ambiguous, ask one question and stop.

2. **Spawn ONE adversarial subagent** (Agent tool, `subagent_type: opus-reviewer` for correctness/design/security-weighted attacks, or `general-purpose` if no reviewer agent is available). Its job is to find reasons this is wrong, weak, or will fail — not to help, not to hedge. Give it the frame from step 1 and the exact prompt below. Run it synchronously (`run_in_background: false`) — you need the critique before you can continue.

3. **Relay the critique to the user, then interpret it — yourself.** Do not just paste the adversary's output and ask the user what to do. For each objection state plainly: right, partly right, or wrong; what it means for the target; what you'd change (or why you'd hold the line). This interpretation is the deliverable of the middle step — the adversary raises, you adjudicate.

4. **Feed your interpretation back to the SAME agent, exactly once** (SendMessage to the agent by name, or resume it). This confirmation pass is the crux of the skill. You are not asking it to attack again — you are asking it to check your reading, using the confirmation prompt below, and to answer per-objection with one of: **aligned** (you got it), **misread** (you misunderstood — here's the actual point), or **unaddressed** (you understood but your fix doesn't close it).

5. **Report the alignment result and stop.** Summarise which objections are aligned, which you misread, which remain unaddressed — and what you'll do with each. Then the skill is done. Do **not** open a third round. If real disagreement remains after the confirmation pass, name it as an open decision for the user; don't keep the adversary running to win it.

## Adversarial subagent prompt (step 2)

> You are an adversarial reviewer. Your only job is to find reasons the following is wrong, weak, risky, or will fail to achieve its stated goal — attack it, do not improve it and do not soften. Be concrete and specific; a vague "consider edge cases" is worthless. Prefer objections that, if true, change the direction of the work over stylistic nits.
>
> **Target:** {one-line description}
> **Intended outcome / definition of good:** {from the frame}
> **The thing itself:** {plan / diff / claim / design — inline it or point to the file}
>
> Return a numbered list of objections. For each: (a) the objection in one sentence, (b) why it matters — the concrete failure or cost if it's ignored, (c) how load-bearing it is (would being right about this change the direction, or just polish it?). End with the single objection you'd stake the review on. Do not include praise, preamble, or a summary — objections only.

## Confirmation prompt (step 4)

> Not another attack — a reading check. For each objection you raised, here is what I took it to mean and what I'm doing about it:
>
> {per-objection: your interpretation + your response/decision}
>
> For each, reply with exactly one verdict and one line of why:
> - **aligned** — I read your objection correctly and my response addresses it.
> - **misread** — I misunderstood; state the actual point in one sentence.
> - **unaddressed** — I understood it, but my fix doesn't actually close it; say what's still open.
>
> Verdicts only, one per objection. No new objections — if something genuinely new occurs to you, say so in a single trailing line and I'll treat it as an open decision, not a new round.

## Guardrails

- **One round-trip, hard stop.** Attack → interpret → one confirmation; the confirmation pass never spawns a third. A "new objection" surfaced in confirmation, or an objection still disputed after it, becomes an open decision named for the user — never another cycle, never an adversary kept alive to argue.
- **You interpret, not the adversary and not the user.** The middle step is the calling agent adjudicating each objection in plain language. Pasting the raw critique and asking "what do you think?" skips the whole point of the skill.
- **Adversary attacks, never helps.** If the subagent starts proposing fixes or praising, it has drifted — its job is objections and, in the second pass, alignment verdicts. Fixes are yours to decide.
- **Load-bearing over nits.** Steer the adversary toward objections that change direction. A pile of style nits is a failed challenge.
