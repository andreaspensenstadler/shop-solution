# Part 3: Study check (individual)

**Name:** Andreas Pensenstadler · **Module:** Admin & Identity · **Checked:** 2026-12-14

**Claim:** "Allowing AI tools made experienced open-source developers 19 % *slower*, although they believed it made them 20 % faster." Source: METR, *Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity*, July 2025 ([blog](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/), [paper, arXiv:2507.09089](https://arxiv.org/abs/2507.09089)).

1. **Who?** 16 experienced open-source developers. Each had contributed to their repository for several years, so they knew the codebase very well. Their AI experience was moderate.
2. **Which task?** Real work in existing systems: 246 issues from their own mature repositories (on average 22k+ GitHub stars and 1M+ lines of code). An average task took about two hours. These were not small new toy tasks.
3. **Compared to what?** A randomized controlled trial. Each issue was randomly assigned to "AI allowed" or "AI not allowed" (normal work without generative AI). Each developer worked under both conditions.
4. **What was measured?** Mainly the completion time each developer reported, compared with forecasts made before the study (developers expected a 24 % speed-up, and ML and economics experts expected one too) and with how fast the developers felt they had been. The authors stress that the study speaks only to time. It does not measure code quality or maintainability as separate outcomes.
5. **When, with which tools?** February to June 2025, mainly Cursor Pro with Claude 3.5/3.7 Sonnet. The results are about 18 months old and two model generations behind the tools we used. METR itself calls them "a snapshot of early-2025 AI capabilities". A METR follow-up in February 2026 ([link](https://metr.org/blog/2026-02-24-uplift-update/)) again found no clear speed-up (−18 %, CI −38 % to +9 %), but it admits that the sample is biased.

**Our own experience:** Our Part 1 evidence can neither support nor refute the claim. Both Admin & Identity feature commits (`259d5d2`, `9917d5f`, about 1,000 added lines, all 14 non-placeholder module files) carry a `Co-Authored-By: Claude` line, and all 50 module tests pass (`pnpm exec vitest run src/features/admin-identity`, 2026-12-14). But we never timed the work without the agent. We also built new code in a young codebase, which is the opposite of METR's setting.
