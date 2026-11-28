# Sources for review-from-linus-torvalds

Provenance for the doctrine in `SKILL.md`. Each entry: the principle it supports, a verbatim quote (or "(paraphrase)" where no clean quote exists), the source, and a verified URL. Section markers (§) point to sections in `SKILL.md`.

Read this only to check an attribution or resolve a dispute about what a principle actually says. The review itself does not need it.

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
