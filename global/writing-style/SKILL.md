---
name: writing-style
author: Ash Coolman
version: 1.0.0
description: Apply when writing or reviewing prose for docs, specs, plans, feedback, PR descriptions, commit bodies, or any reader-facing text. Enforces direct, claim-first, concrete writing — plain words, no drama, no selling, no LinkedIn cadence — and formatting a busy expert can scan. The universal layer the writing-style-pull-request skill builds on. Use when the user asks to "tighten this", "rewrite", "make it less corporate", "remove fluff", "make it scannable", or when drafting any non-code text for a human reader.
---

# Writing style guide

## Target

Direct. Short. Concrete.

The reader should understand the point before deciding whether to continue. Assume a busy expert: respect their time, and do not explain what they already know.

## Core rule

Say the thing. Do not wrap it in policy, posture, framing, or staged logic.

Every word earns its place. A word states a fact the reader acts on, or it goes. Words that display effort, steer the reader, or restate a label are the recurring failure.

## Bad pattern

```text
<Thing A> should be treated as <quality B> for <scenario C> today.
```

Why bad:

- weak verb
- too many qualifiers
- delayed claim
- sounds like policy language
- uses "today" to fake urgency

Better:

```text
<Thing A> is <quality B> now.
```

## Good shape

```text
[claim]

[main reason]

[concrete risk]

[diagnosis]

[action]
```

## Rules

- State the claim first.
- Use the shortest true sentence.
- Keep one idea per sentence.
- Prefer concrete examples over categories.
- Use parentheses for small context only.
- Do not prove obvious implications.
- Do not write transition sentences.
- Do not make the reader wait for the point.
- Say one primary point, then stop; drop caveats and tangents.
- Say each point once; do not restate one fact under different labels.
- Lead with what a thing buys the reader; let a linked file or example carry the how.
- Cut precision theater: round numbers (2.5k, not 2,571); skip exact internal wording.
- A reference is self-describing: any link, label, or abbreviation says what it points to and what the reader gets, from this text alone.
- Avoid staged contrast: "not X, Y".
- Avoid vague policy phrasing.
- Avoid softeners unless accuracy requires them.

## Plain words

- The everyday word wins. A technical term needs a massive advantage to earn its place; default to the plain one.
- Everyday verbs: "shows", "draws", "returns", "sends". Not "derives", "binds", "assembles", "surfaces".
- No jargon where a plain phrase fits: "where it came from", not "provenance"; "say who decided it", not "attribution".
- No coined metaphors or abstraction labels ("pluggable", "seam", "runtime-agnostic"). State the plain fact instead.
- Cut redundant qualifier tails. "Animate items instead of redrawing them" → "Animate items". Test: does removing the tail lose a fact? Keep a tail that carries real information — placement, scope, the actual recommendation.

## No drama, no hooks

- Inform; do not sell or dramatise. Cut anything whose job is to impress.
- No coined headline or slogan. A title names the thing plainly.
- No closing aphorism or mic-drop line. The last sentence of a section is a candidate for deletion before a candidate for keeping.
- No LinkedIn cadence: no "Not X, Y", no "Less X, more Y", no "X is the new Y".
- No parallel-fragment chant: a colon or dash followed by same-shaped fragments run together for rhythm reads as a slogan. Rewrite as one plain sentence, or a real list if each fragment carries a fact.
- No defensive justification: do not pre-argue ("not padding") or rate your own work ("clean", "robust", "seamless").
- Do not fabricate asides or backstory. A design-history note is welcome only when the author adds it.

## Mechanical checks before sending

- em-dash audit: at most one em-dash per page, and never to introduce a corrective reversal (use a comma or parentheses instead)
- negation-clause delete: if a sentence reads `not X` then a positive claim, and the reader was never going to assume X, cut the `not X` half and keep the claim
- heading-redundancy: the first line under a heading must add a fact the heading does not already state; if it only restates the heading, delete it
- density floor: every sentence adds a fact, number, or name the earlier sentences lack; a sentence that only emphasises is deletable

## Format for a reader who skims

A wall of prose does not get read. Use shape to carry the structure.

- Break a point into: a plain title, one line of claim or problem, then a list of the discrete items.
- Vertical lists: three or more items never ride inside one sentence or parenthesis — one per line.
- List only genuine lists: one or two items stay inline; a list of one is just a sentence.
- Do not spoon-feed experts: cut "next steps" or "questions to ask yourself" framing written for a novice.
- No decorative chrome: badges, boxes, uppercase micro-labels, and coloured chips that carry no information hurt legibility — drop them. Let text run to a comfortable reading width rather than squeezing it into a narrow column.
- Co-locate: keep an attribute next to the thing it describes. Do not split one flat list into separate cross-referencing blocks, and do not invent hierarchy where the content is flat.

## Structure

Headings:

- one or two words, never a phrase or sentence; interpretation cost should be near zero
- a heading is a pointer, not content; if context hid in a phrase-heading, move it to the first line under the heading

Bullets:

- no terminal full stop on a bullet or fragment (full stops stay in running prose only)
- one line, one fact; if a bullet needs a second sentence, relabel it (`fix:`, `effect:`) so it stays one clause
- prefer `label: value` over a packed sentence; the label front-loads what the line is about

Sequences and chains:

- watch for asyndetic drift: 3+ clipped sentences with conjunctions stripped (`X was Y. Z leaves W. Doing A puts B.`). Fix by connecting them (`and` / `so` / `where`) or converting to a labelled list
- more than one semicolon in a section is a tell; break into full stops. A clause stacking nouns without conjunctions becomes a plain sentence or a real list
- when a sentence is really a sequence, make it one: `background:` / `effect:` / `fix:` numbered steps beat a `so`-chained sentence

Register:

- symbol shorthand (`=`, `->`, `<->`) belongs in code and code comments, not prose; spell it out in a sentence
- show a code snippet rather than describe code in prose

## Shape the reader's expectation

Anticipate the wrong default and close it in the first line. A reader arrives with an assumption about what a thing is and what it asks of them; if the format invites a wrong one, name the real intent before they act on the wrong one.

- empathise: predict the assumption they walk in with, then correct it up front. A draft PR will be read as a merge request, so open with `NO INTENTION TO MERGE. WILL CLOSE LATER`; a sketch will be read as a proposal, so say it is a sketch
- this is stating intent and status, not reader-modelling; do not write what the reader "might feel" — state what the thing is and is not
- the narrower you make the expectation, the less the reader has to second-guess

## Stronger replacements

```text
should be treated as risky
```

Use:

```text
is risky
```

---

```text
should be considered unsuitable
```

Use:

```text
is unsuitable
```

---

```text
is not a safe default for this environment
```

Use:

```text
is too loose for this environment
```

---

```text
the current threat environment has changed
```

Use:

```text
attacks are more common
```

---

```text
may expose sensitive assets
```

Use:

```text
can expose credentials
```

## Good generic example

```text
<Tool> is too risky now.

<Attack type> is more common.

<Plugin/component/module> can access <sensitive thing>. The security model is from an older environment.

Some safer alternatives:

- <managed option>
- <restricted option>
- <minimal option>
```

## Deletion test

Delete the sentence unless it does one of these:

- states the claim
- gives the main reason
- names the concrete risk
- explains the decision
- lists the action
