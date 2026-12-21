# League Pass price test and a second tier

Status: proposed
Size: small
Summary: The pass is 3.99, at the bottom of the usual range; test 4.99 or more in soft launch and consider a second paid tier.
Priority: 10

## Why

From the 12 December research ([report](../research/2026-12-12-gameplay-and-growth/report.md), pass section): a survey of 44 games with paid passes found 4.99 dollars the most common first-tier price, with 40 of the 44 offering two paid tiers. A 3.99 pass nets about 2.83 and a 4.99 pass about 3.53, so the higher price wins unless it loses more than a fifth of buyers. The report suggests 4.99 with a lower first-season price, plus a "League Pass Plus" at 7.99 to 9.99 with tier skips or gems.

The report also flags that pass holders get 35 gems a day against 15 for free players (`core/src/config.ts`), about 980 a season, against 1,200 gems in the 9.99 pack. That is an inference from the config, not a measured effect.

## What is needed

1. Decide the price before launch (prices are hard to raise later), then test it on Android with Play's price experiments.
2. Review the pass's daily gems against the gem packs.
3. A second tier needs a second product in the stores and RevenueCat, and a premium-plus track.

## Done when

The soft-launch result picks a price, and the pass and gem numbers are consistent.

## From the 15 December review

Test one price once the rewards are settled; hold the second tier. The Pass's extra gems are at most 910 a season (560 from 35 a day against 15, 350 from fourteen premium tiers), against 1,200 in the £9.99 pack. At the same fees £4.99 needs about 80% of the £3.99 buyers to break even on the Pass alone, and a 1,000-install cohort gives about 25 payers of any kind, too few to settle a price. Compare net revenue per eligible player (counting ads and gem buys it displaces), day-seven return and next-season repeat purchase. ([review](../research/2026-12-15-main-review/report.md), section 7)
