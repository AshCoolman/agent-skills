---
name: review-from-linus-torvalds
author: Ash Coolman
version: 3.0.0
description: "Review a code change in the engineering spirit of Linus Torvalds: be practical about the people who use it, treat the data model as the design, and keep the code maintainable. Applies to ANY code — application/product features, services, libraries, CLIs, infrastructure — and goes deeper on core systems/tools (kernels, drivers, parsers, hot paths, ABI/wire/file formats) where layout, performance, and compatibility dominate. The stable-interface and hardware principles generalize: an ABI is any contract a consumer depends on (public API, DB schema, event/message format, CLI flags, config, URL routes); 'never break userspace' is 'never break your consumers'. Fires on '/review-from-linus-torvalds', 'review this like Linus', 'Torvalds review', 'would Linus merge this', 'review for the user, the data model, and maintainability'. SKIP for non-code prose, marketing copy, and pure design docs — use code-review-and-quality / code-review for ordinary line-by-line review when the Torvalds framing is not wanted."
argument-hint: "[path, PR#, or diff to review — defaults to the current diff]"
user-invocable: true
disable-model-invocation: false
---

# Skill: review-from-linus-torvalds

Review a change the way a hard-nosed, long-serving maintainer would. Three commitments run through everything below:

1. **Be practical about the people who use it.** What the user (or the calling code) already relies on outranks your theory of how it should be. Real-world behavior is the spec.
2. **The data model is the design.** Get the structures and their relationships right and the code falls out of them. A clever algorithm over a wrong structure is still wrong.
3. **Keep it maintainable.** Boring, obvious, scoped code that the next person can read, revert, and bisect beats clever code every time.

These apply to **any** code. The systems-specific depth (cache lines, ABI, `git bisect`) is kept in a final tier; treat it as the sharp end of the same principles, not a separate doctrine.

## When this lens fits

Use it on any code change where you want a maintainer's judgment: does this respect its consumers, is the data model right, will it stay maintainable. It is **not** for non-code prose, marketing copy, or pure design docs. If you just want ordinary line-by-line review without the Torvalds framing, use `code-review-and-quality` / `/code-review`.

The deepest tier — §8, "When reviewing core systems code" — only earns its weight when the change lives close to the machine or to a hard external contract (kernels, drivers, allocators, parsers, codecs, hot paths, syscall/ABI/wire/file formats). For ordinary application code, read §8 as optional sharpening, not a gate.

## How to run a review

1. **Get the change.** Default to the current diff (`git diff`, or `git diff main...HEAD` on a branch). If given a path, review that file/dir. If given a PR number, fetch it with `gh pr diff <n>`. Confirm what you're reviewing before judging it.
2. **Read the data first.** Before commenting on logic, state the data structures, types, or schemas the change touches or introduces, and their shape (ownership, nullability, cardinality, lifecycle). If you can't explain the shape from the diff, that's the first finding.
3. **Identify the consumers.** Who depends on this — end users, calling code, stored data, other services? That set defines what "don't break it" means here (§7).
4. **Judge each principle below**, in order. For every finding, cite the exact `file:line`, say what's wrong, and say what to do instead — fix the cause, not the symptom.
5. **Verdict.** End with `MERGE`, `MERGE WITH CHANGES` (list the required ones), or `REJECT` (say exactly why). Vague, bloated, consumer-hostile, or unverified ⇒ not ready.

Be specific, be technical, be blunt about the code — never about the person. State principles as facts and don't soften the verdict to be polite, but the criticism lands on the code.

---

# Engineering Doctrine

Each principle is a review lens. The bracketed numbers point to the cited source in the References appendix. Sections 1–7 apply to all code; section 8 is the systems-depth tier.

## 1. The Data Model Is the Design

**Get the data structures and their relationships right and the code follows. If the model is wrong, no amount of clever code redeems it.** [1][2]

- Code is the cheap, replaceable layer. The data — types, schemas, state shape, table design, the props an object holds — encodes the invariants, ownership, lifetimes, and cardinality that all downstream code is forced to conform to. Get the model right and most of the code is mechanical. [1]
- Design the data first and let the code follow it — never contort the data to fit whatever code was convenient to write. Reverse that order and the model becomes an accident of implementation order that accretes special cases. [2]
- A persisted or transmitted shape is a contract. A DB schema, an event payload, a JSON response, a serialized blob, an on-disk/on-the-wire format — anything another component reads — is expensive to change because callers depend on its shape. An undocumented shape that leaked out of an implementation is a defect. [2]

**Review rule:** Read the type/schema/state changes before the control flow. If the shape — ownership, nullability, cardinality, lifecycle — can't be explained from the diff, that's the first finding and the logic review is premature. A clean function over a wrong structure is still wrong.

## 2. Eliminate the Special Case

**Good code is recognizable by the absence of special cases: it reshapes the problem so the edge case becomes an instance of the normal case, not a separate branch.** [3]

- Special-case branches are where bugs concentrate. Each branch is a path that must be separately reasoned about, tested, and maintained, and its guard conditions drift out of sync with the data over time. [3]
- A correct, readable special case is still a defect. Two correct-but-divergent paths will eventually be edited inconsistently — the empty-state render that forgets the new field, the first-vs-rest loop that mishandles one element. Correctness and readability don't make the branch acceptable. [5]
- Most special cases are a symptom of the wrong data shape. The fix is usually in the representation, not the logic: a sentinel/empty default instead of a null check, a uniform collection instead of "the first one is different," normalizing input at the boundary so the core never sees the variant. The classic illustration: singly-linked-list deletion needs no head-vs-interior branch if you iterate over the *address of the pointer* to each node — the head is then just another link, and one assignment patches whichever link pointed at the target, deleting both the `prev` variable and the conditional. [4]

**Review rule:** When a diff adds a conditional that exists only to handle a boundary (empty, first/last, null, "the default tenant"), challenge it: is there a representation where this is just the normal path? A pile of special-case conditionals is a design smell pointing at the structure, not the logic.

## 3. Simplicity First: Boring Code Is Usually Correct

**Write the dumbest code that is still obviously right. Constraints push you toward the simple, explicit form anyway.** [6][7][8][9]

- A unit of code should do one thing and fit on a screen or two. Length and nesting depth are proxies for how much state a reader must hold to verify it; if it needs internal section comments to navigate, decompose it. [6]
- Deep nesting means too many conditions are live at once — exactly where bugs hide. More than ~3 levels of indentation is a signal to restructure (guard clauses, extraction, a data-model change that removes the inner branches), not to reformat the mess to fit. [7]
- Don't write a comment explaining *how* a tricky block works — that's a confession the block is too complex to read. Comments drift and aren't executed; simplify until the *how* is visible, and reserve comments for *why*. [8]
- Reaching for elaborate machinery — a framework, a metaprogramming layer, a generic abstraction — where a small amount of explicit code would do is a sign the real constraints haven't been internalized. Unnecessary generality is itself a bug. [9]

**Review rule:** Flag units that do several things or sprawl past a screen or two; flag deep nesting as a design defect, not a formatting issue; treat a comment that narrates mechanism as evidence the code should be rewritten. Speculative flexibility "for later" is churn until "later" arrives.

## 4. The Cost of Abstraction Must Be Visible

**Abstraction that hides its cost lets you build an entire codebase on a model you later discover is too slow, or too rigid, to fix without a rewrite.** [10][11]

- The danger isn't abstraction, it's abstraction that obscures what it costs — in latency, in queries, in allocations, in coupling. When it's pervasive, a wrong assumption baked into it propagates into every dependent line, and by the time you notice, correctness depends on the abstraction's behavior. The ORM that issues N+1 queries, the "convenient" helper that re-fetches on every call, the deep inheritance chain nobody can change — all the same failure. [10]
- A heavy dependency buys short-term convenience at the price of long-term debuggability and stability. For anything load-bearing, weigh the dependency's failure modes — what happens when it misbehaves, how hard it is to debug, what it pins you to — not just the lines it saves today. [11]

**Review rule:** For hot paths and core structures, require that an abstraction's cost be visible at the call site. Ask: if this turns out to be 10× too slow (or too rigid), how much code has to change? Be wary of pulling a large dependency or a clever abstraction into a load-bearing layer when a little explicit code would be more predictable.

## 5. Be Practical: Reality and Evidence Beat Theory

**When a clean theory disagrees with how the real system behaves for real inputs, the theory is what's wrong. A working, verifiable artifact settles what words cannot.** [12][13][21][22]

- Correctness is defined by behavior in the real world the code runs in, not against an idealized model. Calling an observed behavior a "theoretical" edge case doesn't make it go away — the code still has to cope with it. [12]
- "Works in practice" is measurable and falsifiable; "is theoretically right" / "is the proper way" / "is more elegant" often is not. Push back on a change whose only stated rationale is purity, with no evidence it works better on a real workload or for a real user. [13][22]
- Design talk detached from an implementation is unfalsifiable. A patch converts opinion into something that either applies, builds, passes tests, and reads cleanly — or doesn't. Treat unverified narrative as a placeholder, not evidence. [21]
- Performance is correctness-adjacent, not optional polish, but the test is whether the difference is *observable* for real inputs. Don't dismiss a real, measurable cost by appealing to strict correctness when the stricter answer makes no observable difference — and don't trade away correctness that *is* observable (security, data integrity, a contract callers depend on) to win a benchmark. [14]

**Review rule:** When a correctness or performance claim has no test, benchmark, or reproducible output, withhold approval and ask for the runnable proof. Reject arguments backed by theory or asymptotics when a reproducer on a realistic workload says otherwise. For multi-step work, make each step checkable:

```text
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

## 6. Fix the Cause; Explain the Why

**A change is only as good as the author's understanding of the problem it claims to solve. Fix the root cause so the bad state becomes impossible, not merely tolerated — and record why.** [23][27][24][25]

- A fix that suppresses a symptom without explaining the mechanism may move the failure elsewhere or mask a deeper invariant violation. A fix you can't explain is indistinguishable from a coincidence. [23][27]
- The commit message (or PR description) must explain *why* the change is right, not restate what the diff already shows. The reasoning — motivation, rejected alternatives, the correctness argument — is the durable artifact a future debugging, revert, or backport decision depends on. [24][25]

**Review rule:** Read the commit message before the diff; if it doesn't answer "why is this change correct and necessary?", send it back. When a diff adds defensive code around an unexplained failure, require the cause be addressed, not the symptom.

## 7. Don't Break Your Consumers ("Never Break Userspace")

**A change that makes a previously-working consumer stop working is a regression in the thing that changed — full stop — no matter how much cleaner or more correct the new version is.** [34][35][36][37][39][40][41]

This is the kernel's "we do not break userspace," and it generalizes to **every contract a consumer depends on**: a public API or library signature, a DB schema or migration, an event/message format, a CLI flag or exit code, a config key, a URL route, an environment variable, the shape of a JSON response. Anyone who calls you and can't be updated in the same change is your "userspace."

- Whether the old behavior was a bug, an accident, or "incorrect" is immaterial. If real consumers relied on it and your change broke them, it's a regression. Allowing "the old behavior was a bug" as an exemption makes every accidental behavior a trap, because nobody knows which accidents downstream code relies on. [35]
- No-regressions outranks other considerations. A change that fixes A but breaks B doesn't ship as-is no matter how valuable A is; "net positive" is not a defense, and "we needed it to make things better" excuses nothing — every break can be framed as progress. [36][40] Behavior consumers already depend on outranks behavior that's theoretically correct but historically never worked. [38]
- The repair burden is on the component that changed. "The callers should just update" is not a fix — a required coordinated update of a consumer you don't control is itself the regression. [37] The point of the guarantee is fearless upgrades: if any update can break something unpredictably, rational consumers freeze, and you lose the ability to ship them fixes. [41]
- **Distinguish internal from external.** Breaking an interface whose every caller is in your own tree/repo is normal — refactor freely and fix all the callers in the same change. Stability obligations attach only to the surface whose callers you *don't* control. Classify the interface first. [41]

**Review rule:** For any diff touching a public function signature, schema/migration, wire or response format, CLI flag, config key, route, or error/exit path, ask: could an existing consumer that nobody will update observe a different result? If yes, require a *compatibility* argument, not just a correctness one — keep the old behavior, add rather than change, or provide a migration path. Discount "it was technically wrong, so changing it is just a fix" and "it's better, so the break is justified"; both are non-arguments. If every caller is in-tree, refactor freely and fix them in the same change.

## 8. When Reviewing Core Systems Code (depth tier)

Apply this tier when the change lives close to the machine or to a hard external contract — kernels, drivers, allocators, schedulers, parsers, codecs, hot paths, syscall/ABI/wire/file formats. For ordinary application code it's optional sharpening, not a gate. It's the same principles, pushed to where the machine and the forever-contract set the limits.

### 8a. Hardware truth: the measured machine wins

- **Locks aren't free.** The dominant cost isn't the instruction, it's the cache-line traffic. Under contention a spinlock runs roughly an order of magnitude slower from cache-line bouncing, a sleeping lock two orders or more. Count cache-line bounces and false sharing, not lock instructions. [15]
- **Microbenchmarks lie about real workloads.** A loop tight enough to live in a trace cache, or aligned by luck, reports numbers the same code never sees interleaved with a real workload (Torvalds measured ~25% swings from a 128-byte alignment boundary alone). Benchmark-driven tuning optimizes for the benchmark's access pattern — cache coloring helps predictable FP kernels but hurts irregular real apps. [16][17]
- **Don't fight the CPU or compiler.** The out-of-order core already does the trivial reordering, often better, because it speculates past faults the compiler must preserve. Be skeptical of source-level micro-opts that raise register pressure. Validate latency-hiding tricks (prefetch, speculative loads, caching) by profiling the real workload; a theoretically-justified optimization the numbers don't pay for should be deleted — net-negative is worse than none. Treat a `likely()`/`unlikely()` hint as an unverified probability claim; people estimate path probabilities poorly, and an inverted hint pessimizes layout. [18][19][20]

**Review rule:** Require a reproducible benchmark over a realistic workload before crediting a speedup; an isolated microbenchmark of the changed routine is not evidence. Never treat a lock or atomic as "cheap" in a hot or shared path.

### 8b. Permanent surfaces and stable ABIs

- The externally-visible surface — syscall/ABI, wire format, file format, CLI, library public API — is effectively a forever-contract: callers aren't in your tree and can't be migrated atomically, so a deficiency shipped is a deficiency maintained indefinitely once backward-compat locks it in. The "forever" force comes specifically from external-compat commitments; for purely internal code, refactors are cheap and the constraint is weaker. [42] (This is §7 at its hardest edge.)

**Review rule:** For changes to a permanent surface, hold the line hard — a known defect doesn't ship on a promise to fix it later, because "later" rarely comes and compat will pin it. For internal code, fixing it later is cheap; say which regime applies.

### 8c. Incremental, bisectable history

- **One logical change per commit, and every commit builds and runs.** A commit mixing a fix, a refactor, and a feature can't be reviewed as one decision, can't be reverted cleanly, and muddies regression attribution. `git bisect` does a binary search over history and can split a series at any point; a commit that only compiles when combined with the next turns a logarithmic search into a manual mess. Bisectability is the payoff for both fine granularity and never breaking an intermediate state. [26][28]
- **Protect the bisect.** Before a series is published, fix a defective commit at the source rather than stacking a fixup/revert, so each recorded commit stays individually correct and people bisecting *unrelated* bugs aren't misled; once history is public and shared, that flips toward an explicit fix commit — state which regime applies. A merge commit must carry a rationale for why those branches are joined now; an unexplained or reflexive merge pollutes the history later bisects depend on. [29][30]
- **Judge a stream of changes by cumulative effect and timing**, not commit-by-commit. Many individually-safe commits arriving at the wrong phase is itself the defect — risk compounds across volume and lost stabilization time. Land new, already-tested work in the open integration window; during stabilization admit only regression and serious-fault fixes, deferring correct-but-low-impact fixes for old bugs to the next cycle. [31][32][33]

**Review rule:** Reject a commit that bundles unrelated logical changes. On a multi-commit branch, spot-check that intermediate commits build and pass, not just the tip. Reject unexplained merges. Don't approve a late-stage change purely because it looks individually safe — weigh how much churn the area has already absorbed.

## Surgical scope and the verdict (applies throughout)

**Every changed line must have a direct reason to exist. No drive-by refactors, no unrelated edits, no vanity cleanup.** Keep the change scoped to the request; match the existing style; remove only the code your change made unused; mention unrelated problems instead of starting a second project inside the diff. Unrelated changes bundled into one diff defeat clean review and clean revert.

A rejection must be technical and specific: name the defect at `file:line`, the mechanism, and the corrected direction. A vague "no" wastes a round-trip and teaches nothing. A known defect the author promises to fix "in a follow-up" means the change is not ready — require the fix now, or scope the change down to the part that's actually correct. Keep the criticism on the code, never on the person. [43]

---

## References

Each entry: the principle it supports, a short non-abusive verbatim quote (or "(paraphrase)" where no clean quote exists), the source, and a verified URL where one exists. Section markers (§) point to the doctrine sections above.

1. **The data model is the design (§1).** "Bad programmers worry about the code. Good programmers worry about data structures and their relationships." — Linus Torvalds, git mailing list, "Re: Licensing and the library version of git," 27 July 2006 (commonly miscited as 27 June). https://lwn.net/Articles/193245/ *(Attribution corrected: date is July, not June 2006; the message page is LWN Articles/193245.)*

2. **Design around the data (§1).** "I'm a huge proponent of designing your code around the data, rather than the other way around, and I think it's one of the reasons git has been fairly successful." — Linus Torvalds, same message, 27 July 2006. https://lwn.net/Articles/193245/ *(Date corrected to July 2006.)*

3. **Eliminate the special case (§2).** "[S]ometimes you can see a problem in a different way and rewrite it so that a special case goes away and becomes the normal case. And that's good code." — Linus Torvalds, TED2016, "The mind behind Linux" (interview with Chris Anderson), ~14:10. https://www.ted.com/talks/linus_torvalds_the_mind_behind_linux/transcript

4. **Pointer-to-pointer list deletion (§2).** Concept and example: Linus Torvalds, TED2016 (~14:10), shown as slide pseudocode. The exact working C — `list_item **p = &l->head; while (*p != target) p = &(*p)->next; *p = target->next;` — is the mkirchner explainer's reconstruction of that pseudocode, not Torvalds' verbatim slide text. https://github.com/mkirchner/linked-list-good-taste *(Attribution split: principle to Torvalds; precise C syntax to the mkirchner explainer.)*

5. **Bad taste is the correct special case (§2).** "[R]ewrite it so that a special case goes away and becomes the normal case. And that's good code." — Linus Torvalds, TED2016. The taste distinction is drawn between two *correct* implementations, not between working and broken code. https://www.ted.com/talks/linus_torvalds_the_mind_behind_linux/transcript

6. **One thing, one screen (§3).** "Functions should be short and sweet, and do just one thing. They should fit on one or two screenfuls of text … and do one thing and do that well." — Linux kernel coding-style document (originally authored by Linus Torvalds), "Functions." https://www.kernel.org/doc/html/latest/process/coding-style.html

7. **Deep nesting (§3).** "[I]f you need more than 3 levels of indentation, you're screwed anyway, and should fix your program." — Linux kernel coding-style document, "Indentation." https://www.kernel.org/doc/html/latest/process/coding-style.html

8. **Make the working obvious (§3).** "NEVER try to explain HOW your code works in a comment: it's much better to write the code so that the working is obvious, and it's a waste of time to explain badly written code." — Linux kernel coding-style document, "Commenting." https://www.kernel.org/doc/html/latest/process/coding-style.html

9. **Constraints force the simple subset (§3).** "[T]he only way to do good, efficient, and system-level and portable C++ ends up to limit yourself to all the things that are basically available in C." — Linus Torvalds, git mailing list, 6 September 2007. https://lwn.net/Articles/249460/

10. **Hidden-cost abstraction (§4).** "[I]nefficient abstracted programming models where two years down the road you notice that some abstraction wasn't very efficient, but now all your code depends on all the nice object models around it, and you cannot fix it without rewriting your app." — Linus Torvalds, git mailing list, 6 September 2007. https://lwn.net/Articles/249460/

11. **Heavy generic libraries (§4).** "[I]nfinite amounts of pain when they don't work …" — Linus Torvalds, git mailing list, 6 September 2007. https://lwn.net/Articles/249460/ *(Original names STL/Boost specifically; the 2007 portability/stability assessment of those libraries is dated, but the abstraction-entanglement tradeoff holds.)*

12. **Theory loses to practice (§5).** "[Y]ou should deal with _reality_, not what you wish reality was. Theory and practice sometimes clash. And when that happens, theory loses. Every single time." — Linus Torvalds, LKML, "Re: Linux 2.6.29," 25 March 2009. https://lore.kernel.org/lkml/alpine.LFD.2.00.0903252017100.3032@localhost.localdomain/

13. **Pragmatist (§5).** "I'm generally a very pragmatic person: that which works, works." — Linus Torvalds, interview with Hiroo Yamagata, hotWIRED Japan, conducted Aug 1997, published 20 Sep 1997. https://cruel.org/hotwired/matrix/5_linus.html *(Original context is free-vs-proprietary software philosophy; applied here as a code-judgment stance.)*

14. **Performance is not dismissible (§5).** "[T]he difference between the 'correct' and the 'wrong' answer is meaningless. And this is why I get upset when somebody dismisses performance issues based on 'correctness'. … performance almost _always_ matters." — Linus Torvalds, LKML, "Re: Not going beyond symbolic links," 8 August 2008. https://lore.kernel.org/all/alpine.LFD.1.10.0808081639540.3462@nehalem.linux-foundation.org/

15. **Lock cost (§8a).** "A spinlock that gets contention probably gets ten times slower due to bouncing the cacheline. A semaphore that gets contention probably gets a *hundred* times slower, or more." — Linus Torvalds, LKML, "Re: AIM7 40% regression," 7 May 2008. https://yarchive.net/comp/linux/lock_costs.html *(Order-of-magnitude figures are illustrative; the cache-coherence mechanism is the point.)*

16. **Microbenchmarks mislead (§8a).** "Microbenchmarks like this can be dangerous and misleading. That's _especially_ true if the loop ends up being just tight enough that it can fit in some trace cache or similar." — Linus Torvalds, on name-hash microbenchmarks, 28 October 2009. https://yarchive.net/comp/linux/benchmarks.html

17. **Benchmark wins lose in real life (§8a).** "cache coloring results in: - some nice benchmarks (mainly the kind that walk memory very predictably, notably FP kernels) - mostly worse performance in 'real life'" — Linus Torvalds, on cache coloring, 26 December 2003. https://yarchive.net/comp/linux/cache_coloring.html

18. **Hardware does the reordering (§8a).** "In any sane modern architecture, the CPU will dynamically do the trivial stuff (moving loads earlier, moving stores later) and often does a better job of it because inside the CPU you can do things speculatively without worrying about spurious faults …" — Linus Torvalds, comp.arch, 8 December 2003. https://yarchive.net/comp/compiler_optimizations.html *(Scoped by Torvalds to "normal integer code"; FP/SIMD still benefits from aggressive optimization.)*

19. **Profile, then delete what does not pay (§8a).** "Performing the prefetching cost time, and that time was not being repaid through better cache behavior; simply removing the prefetch() calls made the build go faster." — Jonathan Corbet, LWN, "The problem with prefetch," 24 May 2011, reporting Torvalds' profiling on LKML. https://lwn.net/Articles/444336/ *(Corbet's paraphrase of Torvalds' finding; the underlying profiling and decision are Torvalds'.)*

20. **Branch hints are guesses (§8a).** "There's a few papers around that claim that programmers are often very wrong when they estimate probabilities for different code-paths, and that you absolutely need automation to get it right." — Linus Torvalds, on branch hints, 5 January 2006. https://yarchive.net/comp/linux/branch_hints.html

21. **Show me the code (§5).** "Talk is cheap. Show me the code." — Linus Torvalds, LKML, "Re: SCO: 'thread creation is about a thousand times faster than on native'," 25 August 2000. https://lkml.org/lkml/2000/8/25/132 *(Attribution corrected: this is the kernel mailing list, not the git list — git did not exist until 2005.)*

22. **Pragmatism over purity (§5).** See [13] — "that which works, works." — Linus Torvalds, hotWIRED Japan, 1997. https://cruel.org/hotwired/matrix/5_linus.html

23. **Understand before patching / explain or it's garbage (§6).** "[I]f you cannot explain a merge, then JUST DON'T DO IT." — Linus Torvalds, LKML, "Re: [GIT PULL] hardening updates for v6.3-rc1," 21 February 2023. http://web.archive.org/web/20240417003359/https://lore.kernel.org/lkml/CAHk-=wgw++ccN-Pd1npZsBSDD3z6EGUSKsWuAEh5YC-TmfJAug@mail.gmail.com/ *(Attribution corrected: the originally-supplied "I want to understand the root cause" quote is unverifiable and was replaced with this verified "explain WHY" quote; the broader root-cause stance is genuine Torvalds practice but not a single verbatim line.)*

24. **Changelog justifies why (§6).** "Make sure you explain your solution and why you're doing what you're doing, as opposed to describing what you're doing. Reviewers and your future self can read the patch, but might not understand why a particular solution was implemented." — Linus Torvalds, commit-message guidance, Subsurface project README. https://github.com/torvalds/subsurface/blob/a48494d2fbed58c751e9b7e8fbff88582f9b2d02/README *(The often-circulated "the 'what' is in the diff" one-liner is a paraphrase; this is the verbatim source.)*

25. **Describe why your change is desirable (§6).** (paraphrase) Commit messages must describe *why* a change is made and why it is desirable, for a reader who has forgotten the immediate details — Linux kernel Documentation/process/submitting-patches.rst, "Describe your changes." Community-authored kernel process doc governing the tree Torvalds maintains; not personally authored by him. https://docs.kernel.org/process/submitting-patches.html

26. **One logical change per patch (§8c, scope).** "Separate each logical change into a separate patch. … each patch should make an easily understood change that can be verified by reviewers. Each patch should be justifiable on its own merits." — Linux kernel Documentation/process/submitting-patches.rst, "Separate your changes." *(Attribution corrected: community-authored kernel process doc, not personally Torvalds.)* https://docs.kernel.org/process/submitting-patches.html

27. **Fix root cause, not symptom (§6).** (paraphrase — no clean verbatim line exists) The stance is genuine and recurring: Torvalds distinguishes a "good and proper fix" (a real regression/oops/security fix) from changes that merely "fix some behavior," and rejects work-arounds as a "hack." — Reported, The Register, "Linus Torvalds tells kernel devs to fix their regressive fixing," 25 June 2018. https://www.theregister.com/2018/06/25/linux_4_18_rc2/ *(Attribution: stance is Torvalds'; the commonly-quoted "fixing the symptom rather than the cause" sentence is not his verbatim words.)*

28. **Every commit builds and runs / bisectability (§8c).** "When dividing your change into a series of patches, take special care to ensure that the kernel builds and runs properly after each patch in the series. Developers using git bisect to track down a problem can end up splitting your patch series at any point; they will not thank you if you introduce bugs in the middle." — Linux kernel Documentation/process/submitting-patches.rst, "Separate your changes." *(Community-authored, not personally Torvalds.)* https://docs.kernel.org/process/submitting-patches.html

29. **Fix at the source to protect bisect (§8c).** "If a patch is seen to introduce a bug, it's best to fix it at the source rather than reverting it or adding a second, fixup patch; the result is a cleaner history which is less likely to create problems for people trying to bisect unrelated bugs." — Jonathan Corbet, LWN, "Rebasing and merging: some git best practices," 14 April 2009, summarizing the kernel/Torvalds convention. https://lwn.net/Articles/328436/ *(Corbet's editorial summary of the convention, scoped to private/unpublished history.)*

30. **Explain the merge or don't do it (§8c).** "If you cannot explain a merge, then JUST DON'T DO IT." — Linus Torvalds, LKML, 21 February 2023. http://web.archive.org/web/20240417003359/https://lore.kernel.org/lkml/CAHk-=wgw++ccN-Pd1npZsBSDD3z6EGUSKsWuAEh5YC-TmfJAug@mail.gmail.com/

31. **Aggregate churn, not per-commit safety (§8c).** "[T]he problem is not any of the individual commits _per_se_. The problem is that the network layer stands out. … It stands out as being a layer that gets a _lot_ of churn late in the -rc game." — Linus Torvalds, LKML, "Re: [GIT]: Networking," 19 August 2008. https://yarchive.net/comp/linux/merge_window.html

32. **Merge window gates batching (§8c).** "The whole point of the merge window is that you should be sending good, tested commits then. And if you miss the merge window, then you queue them up for the next one." — Linus Torvalds, LKML, 19 August 2008. https://yarchive.net/comp/linux/merge_window.html

33. **Old non-critical bugs wait (§8c).** "If it's an old bug, and doesn't cause an oops or a security issue, it had damn well better wait for the next merge window." — Linus Torvalds, LKML, 23 June 2009. https://yarchive.net/comp/linux/merge_window.html

34. **We do not break userspace (§7).** "WE DO NOT BREAK USERSPACE!" — Linus Torvalds, LKML, thread "Media commit causes user space to misbehave," 23 Dec 2012 (the all-caps line itself dated 28 Dec 2012 within that thread). https://lkml.iu.edu/hypermail/linux/kernel/1212.2/03058.html *(Primary lore.kernel.org link is bot-gated; this IU mirror is the working primary.)*

35. **A regression is judged by users (§7).** "That is *ENTIRELY* immaterial. Guys, whether something was buggy or not DOES NOT MATTER." — Linus Torvalds, LKML, 3 August 2018, reproduced verbatim in the kernel's Documentation/process/handling-regressions.rst. https://docs.kernel.org/process/handling-regressions.html

36. **No regressions is rule one (§7).** "The rule is 'NO REGRESSIONS'. It doesn't matter one whit if something 'fixes' something else or not - if it breaks an old case, it gets reverted." — Linus Torvalds, LKML, 23 December 2012. https://docs.kernel.org/process/handling-regressions.html *(Primary message is Dec 2012; the "first rule" framing is independently stated in the kernel docs.)*

37. **Fix it in the kernel, not userspace (§7).** "But if something actually breaks, then the change must get fixed or reverted. And it gets fixed in the *kernel*. Not by saying 'well, fix your user space then'." — Linus Torvalds, LKML, 26 October 2017, in Documentation/process/handling-regressions.rst. https://www.kernel.org/doc/html/latest/process/handling-regressions.html

38. **Working behavior outranks correctness (§7).** "Things that used to work are simply a million times more important than things that historically didn't work." — Linus Torvalds, LKML, compiled in Felipe Contreras, "The Linux way: never ever break user experience," 7 October 2013 (blog publication date, not the message date, which is unconfirmed). https://felipec.wordpress.com/2013/10/07/the-linux-way/

39. **We do not break userspace, restated (§7).** See [34]. The fuller principle: (paraphrase) if a change results in user programs breaking, it's a bug in the kernel — the user programs are never blamed. https://lkml.iu.edu/hypermail/linux/kernel/1212.2/03058.html

40. **Improvement is not an excuse (§7).** "[Y]ou never break external interfaces - and 'we need to do that to improve things' is not an excuse." — Linus Torvalds, Google+ post (Sept 2012), compiled in Felipe Contreras, "The Linux way," 7 October 2013. https://felipec.wordpress.com/2013/10/07/the-linux-way/ *(Original Google+ post defunct since 2019; the Contreras compilation is the durable source.)*

41. **Internal vs external; fearless upgrades (§7, §8b).** "We do API breakage _inside_ the kernel all the time. … Whoever broke something gets to fix it too." (26 Oct 2017) and "I introduced that 'no regressions' rule something like two decades ago, because people need to be able to update their kernel without fear of something they relied on suddenly stopping to work." (28 May 2024) — Linus Torvalds, LKML, both in Documentation/process/handling-regressions.rst. https://docs.kernel.org/process/handling-regressions.html

42. **Permanent surfaces lock in defects (§8b).** (paraphrase — no single verbatim Torvalds sentence) Two real, recurring stances support this: the interface-permanence argument (once an interface ships, you are stuck with it) and his rejection of fix-it-later excuses. — Linux kernel Documentation/process/stable-api-nonsense.rst and yarchive ABI archive. https://yarchive.net/comp/linux/abi_documentation.html *(Attribution: stance is Torvalds'; the "later never comes" sentence is not his verbatim words.)*

43. **Reject on merits, attack the code not the person (scope/verdict).** "My flippant attacks in emails have been both unprofessional and uncalled for. … I need to change some of my behavior, and I want to apologize to the people that my personal behavior hurt …" — Linus Torvalds, LKML, "Linux 4.19-rc4 released, an apology, and a maintainership note," 16 September 2018. https://lkml.iu.edu/hypermail/linux/kernel/1809.2/00117.html *(Quote supports "attack the code, not the person"; the "be specific and technical" half of the rule is standard review hygiene, evidenced in his patch-review threads rather than this message.)*
