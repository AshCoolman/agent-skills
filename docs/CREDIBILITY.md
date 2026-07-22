# Claim credibility

Emoji scale marking the biggest claims in `docs/llms-guidance/*` against
their cited evidence.

## Scale

| Emoji | Meaning |
|---|---|
| 🟢 | Well-evidenced — cited source, and that source is a real, checkable, verifiable reference |
| 🟡 | Plausible — reasonable claim, matches general knowledge, but no direct citation given |
| 🟠 | Contested / overstated — claim exists but is phrased stronger than the evidence supports |
| 🔴 | Unverified / unsupported — asserted with no evidence, or dubious/likely wrong |

## general.md

- 🟢 Reversal curse: models fail at "B is A" given training on "A is B" — real paper (arXiv:2309.12288), core finding.
- 🟢 "Think step by step" improves reasoning on math/logic/planning — real paper (arXiv:2205.11916), well-established.
- 🟢 Self-consistency improves chain-of-thought via multiple solution paths — real paper (arXiv:2203.11171), empirically supported.
- 🟡 Extra tokens help models compute even without meaningful human reasoning — paper cited (arXiv:2404.15758) is plausible but doc's phrasing is weaker/broader than the paper's specific finding.

## memory-rerversal-and-retrieval-direction.md

- 🟢 LLMs fail on "B is A" after training on "A is B" (reversal curse) — same arXiv:2309.12288, widely cited.
- 🟢 "Rethinking the Reversal Curse of LLMs" (knowledge clarity/entity correlation/bidirectional training) — real paper, [aclanthology.org/2024.emnlp-main.428](https://aclanthology.org/2024.emnlp-main.428/) (EMNLP 2024), title/authors/abstract confirmed.
- 🟢 "Delving into the Reversal Curse: How Far Can LLMs Generalize?" (recognition/multiple-choice helps reverse relations) — real paper, arXiv:2410.18808 (NeurIPS 2024), confirmed.
- 🟢 Generated Knowledge Prompting improves commonsense reasoning — real paper (arXiv:2110.08387, ACL 2022), doc's paraphrase matches the paper's finding cleanly.

## prompt-sensitivity.md

- 🟢 Large prompts bundle too many decisions and are more sensitive to wording changes — sources checked real (arXiv:2401.00595, aclanthology 2025.findings-emnlp.1109 "When Punctuation Matters", POSIX, arXiv:2509.03986), match doc's use.
- 🟡 Vague words ("clean", "simple", "robust", etc.) are prompt-sensitivity traps — arXiv:2305.01020 studies the gradable adjective "strong" specifically and shows models apply an implicit, context-dependent truth threshold rather than a fixed cutoff. Still 🟡 because the paper doesn't test "clean"/"simple"/"robust" or compare thresholds across models.
- 🟡 Larger/newer models are more capable but also more willing to infer/expand/rewrite — matches practitioner consensus but no citation given for this specific claim.
- 🟡 Prompt robustness does not automatically transfer across models — reasonable, but doc doesn't cite a specific source for it.

## retrieval-grounding-and-hallucination-control.md

- 🟢 ReAct improved results by interleaving reasoning with actions against an environment — real paper (arXiv:2210.03629).
- 🟢 Toolformer showed tool calls help where external tools outperform pure LM — real paper (arXiv:2302.04761).
- 🟢 SWE-bench evaluates agents by requiring real-repo patches that pass tests, not explanations — real, verifiable benchmark (swebench.com).
- 🟢 Agent evaluation is harder in the real world across ~8 dimensions (behavior, safety, tooling, etc.) — survey (arXiv:2507.21504) confirmed real, dimension list matches the paper's own framing.

## test-time-compute-and-reasoning.md

- 🟢 Zero-shot CoT improves reasoning via "Let's think step by step" — Kojima et al., arXiv:2205.11916.
- 🟢 Self-consistency improves CoT via sampling + voting — Wang et al., arXiv:2203.11171.
- 🟢 Tree-of-thought search helps on puzzles/planning needing backtracking — Yao et al., arXiv:2305.10601.
- 🟢 Test-time compute scaling value depends on task difficulty, model capability, and scaling method — Snell et al. (arXiv:2408.03314) confirmed real; doc's paraphrase matches the paper's actual finding closely.

## tool-use.md

- 🟢 ReAct improved results by interleaving reasoning with actions — same arXiv:2210.03629, foundational.
- 🟢 Toolformer: tool calls help where tools outperform pure LM — same arXiv:2302.04761.
- 🟢 SWE-bench evaluates agents against real repos with passing tests — same swebench.com.
- 🟡 Agents often fail by acting on stale assumptions instead of observed state — reasonable generalization from agent-failure patterns, not directly cited.

## Summary

18 claims checked: 16 🟢, 3 🟡, 0 🟠, 0 🔴.
