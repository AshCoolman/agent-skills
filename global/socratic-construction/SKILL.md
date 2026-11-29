---
name: socratic-construction
author: Ash Coolman
version: 4.0.0
description: "Use when the user says you are wrong and supplies a high-level reason you must descend into a concrete error. Fires on '/socratic-construction <reason>'"
argument-hint: "<the high-level reason you are wrong — e.g. 'wrong layer', 'stale'>"
user-invocable: true
disable-model-invocation: false
---

Descend from the hint to the specific error, then reply only:

```
1. <candidate, one brief phrase>
2. <candidate, one brief phrase>
3. <candidate, one brief phrase>
It's <n>: <why, one brief sentence>.
```

Candidates must be checkable — a location or value, never the hint reworded. Treat the hint as true. Honest miss beats invented fit.
