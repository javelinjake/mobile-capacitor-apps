# Player upgrades past 99, and ways to spend every coin

Status: agreed
Size: large
Summary: A maxed player has nowhere to go, and coins pile up late in the game. Design first, then numbers in the config.
Priority: 5

## Why

Jake: players have traits you can expand, but it is unclear how far they can go after the 99 cap, so the whole upgrade path needs a look; and since you can earn more coins than you can spend, either add more ways to spend them or make it so all your money can be spent.

## What is there today

Checked in the code on 14 December:

- Rating stops at 99 (`MAX_RATING`, `core/src/cards.ts`).
- Stars stop at 5 (`maxStars`).
- Training sessions are capped by rarity: 3, 4, 5, 6 and 8 for grassroots, semi-pro, pro, star and legend (`trainingCap`, `config-squad.ts`).

The coin bank on day 365 in [pacing-report-v12](../reference/pacing/pacing-report-v12.md) is 69,087 for an idle club, 265,242 for a casual one, 849,190 for the engaged and skilled profile and 2,337,252 for a casual club that watches every ad. The research report quotes "about 1.9 million" for an engaged club, which does not match any line of v12 (it may be from an earlier version); use the pacing report. Idle Eleven's reviewers complain of being "stuck with basically nothing to do" after the cap; the idle genre's usual answer is prestige, a chosen reset for a permanent boost ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 5).

## Questions to decide

1. What can a maxed player still do: more skill or trait levels, a prestige step, cosmetics?
2. What should coins buy once everything is built: more stand and building levels, coin-priced events, a sink whose price rises?
3. Should a season end reset anything, with players retiring into legends?

## What is needed

A short design note, with every number in the config, then the pacing simulation re-run so the sinks absorb the late bank without touching the early game. Rules go in `core`.

## Done when

A maxed player always has a next goal, and a year of engaged play does not end with a bank that has nothing to buy.

## From the 15 December review

The [review](../research/2026-12-15-main-review/report.md) (section 2) re-ran the pacing simulator for 365 days, five seeds a profile (7000–7004), once with the
original shop at `27f9fae` and once with the two coin packs set to zero. Taking the coin packs away leaves the engaged club with 1,739,078
more coins at a year and its five 99s 22 days later; the casual club 35 days later. Its suggestions:

- **After 99:** keep the cap. A 99 with stars left still improves (stars three to five unlock and raise a skill; show the
  next gain from `nextStarGain`). At five stars, a career record, milestone or special shirt for a favourite player.
- **After the big purchases:** not a general price rise (the idle club has built 12.8 of 28 stand levels at a year). Try
  a daily choice of a named duplicate for a skill upgrade, or a missing player for a themed five; then optional, repeatable
  club projects (a trophy display after each title).
- **Next simulation:** compare against both runs above. Track days to first promotion, five 99s, five fully upgraded
  starters, purchases after the last stand, spare cash and days with nothing useful to buy. Add a collector profile that
  keeps Nations and Clubs squads for the Gauntlet. The scripts' `claimAll` leaves out goals, the calendar, Pass tiers
  and the new daily Gauntlet goal.

## Follow-up with named offers

The [config 13 rerun](../reference/pacing/pacing-report-v13.md) includes the [named offers](../archive/2026-12-14-close-paid-routes-to-packs.md). At day 365, the engaged profile averaged 999,284 coins and the all-ad profile 2,460,310. Both had built all 28 stand levels. The idle and ordinary casual profiles averaged 13.8 and 23.6 levels. Test optional purchases for completed grounds first. Add a manager who declines unsuitable named offers to the next simulation. The current model buys according to budget and the sample has only five clubs per profile.

## Agreed direction

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) M6–M9 keeps 99 and five stars. Club-lifetime careers survive sales, targeted requests share transfer limits and cosmetic projects unlock at full stands.
