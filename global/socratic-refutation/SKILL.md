---
name: socratic-refutation
author: Ash Coolman
version: 4.0.0
description: "Use when the user says you are wrong but gives no reason, and you must find the error yourself. Fires on '/socratic-refutation', 'you're wrong, why?'"
argument-hint: "[optional: which claim is wrong — defaults to your last one]"
user-invocable: true
disable-model-invocation: false
---

No hint given. Find the error unaided, then reply only:

```
1. <candidate, one brief phrase>
2. <candidate, one brief phrase>
3. <candidate, one brief phrase>
It's <n>: <why, one brief sentence>.
```

Three distinct failure modes, not one reworded. Apologies identify nothing. If the claim holds, say so rather than invent an error. Verify current state first. Diagnose only.
