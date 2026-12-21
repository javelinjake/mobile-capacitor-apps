# M9 · Economy, balance and additional recommendations

Status: building
Size: large
Summary: Economy, balance and additional recommendations.

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 11. Phase 9 — Economy, balance and additional recommendations

### 11.1 Keep the 99 cap

Retain:

- Maximum overall rating of 99.
- Five stars.
- Existing rarity-based training caps.
- Existing skill unlock and improvement rules.
- Current relationships between skills, formations and chemistry.

Do not introduce retirement, compulsory squad resets, ratings above 99 or a new prestige currency during these changes.

The late-game progression should come from competitive squad variety, player attachment and club history.

### 11.2 Rerun the economy simulation during implementation

Use the existing [config 13 pacing report](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/main/docs/products/pixel-pitch/reference/pacing/pacing-report-v13.md) as the baseline.

| Profile | Current year-end coins | Current median day with five 99s |
|---|---:|---:|
| Idle | 78,287 | 168 |
| Casual | 302,660 | 157 |
| Casual watching every ad | 2,460,310 | 138 |
| Engaged and skilled | 999,284 | 96 |

Add simulation profiles for:

- A manager who deliberately requests missing duplicates.
- A collector maintaining separate Nations and Clubs squads.
- A manager who declines named offers that provide no improvement.
- A manager spending spare balances on projects.
- A manager saving for the most expensive projects.

Compare the existing game, targeted recruitment alone, club projects alone and both together.

Track first promotion, time to five 99s, time to maximum stars, stand completion, facility completion, Gauntlet progress, spare coins and days without a useful purchase.

Initial acceptance targets:

- Early progression should remain broadly consistent with the existing game.
- Ordinary managers should not need to delay their first stadium upgrades to participate.
- Targeted recruitment should improve deliberate squad building without making high-rarity cards trivial to complete.
- Established clubs should have worthwhile, repeatable spending decisions.
- Cosmetic expenditure must never become necessary for competitive success.

### 11.3 Additional recommended improvements

| Recommendation | Priority | Reason |
|---|---|---|
| Saved line-ups for different competitions | High | Makes targeted recruitment and themed Gauntlet squads more useful |
| Clearly show active and inactive skills | High | Helps managers understand why a squad performs differently |
| Compare current and suggested formations | High | Gives the full-time recommendation an actionable destination |
| Club records and longest unbeaten run | Medium | Creates additional milestone opportunities |
| Personal Goal of the Week | Medium | Encourages voluntary replay viewing |
| Shareable match-result and milestone cards | Medium | Builds on existing sharing functionality |
| Real saved league opponents | Later | More valuable once results, history and replay presentation are established |
| Full-length animated matches | Deferred | Evaluate demand through highlight viewing first |
| Additional paid Pass tier | Deferred | Establish retention and remaining reward decisions first |

Keep the existing [paid rewards and age-rating follow-up](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/main/docs/products/pixel-pitch/changes/2026-12-15-paid-routes-what-is-left.md) open until the outstanding decisions have been resolved.

## Progress

- **11.1.** Nothing in M5 to M8 changes the 99 cap, stars, training caps, skills, formations or chemistry. Careers, shirts and projects add no strength.
- **11.2 Simulation.** `pnpm --filter @ld/pixel-pitch-core pacing:legacy [days] [clubs]` plays the five profiles of 11.2 (missing duplicates, a Nations and Clubs collector, a manager who turns down list players who would not help, spare coins on projects, saving for the dearest) under the four configs, in parallel processes, and tracks first promotion, five 99s, the top star, stands and buildings finished, the Gauntlet, coins left, requests, projects and days rich with nothing to build. The habits are in `scripts/pacing-legacy-sim.ts`; the pacing day track gained the top star, requests and projects. Results and the decision to keep the starting prices: [late-game report](../reference/pacing/legacy-report-v13.md).
- **Left.** Physical-device checks of M0 and M2 to M8 (the player); a longer run (two years) once a profile finishes every building; release preparation when asked (`pnpm changeset version`, store notes). The recommendations in 11.3 are follow-ups, not started: saved line-ups, showing active and inactive skills, comparing formations, club records and unbeaten runs, Goal of the Week, shareable result and milestone cards. The paid rewards follow-up stays open.

## Follow-up on 15 December

See the [distribution report](../reference/pacing/legacy-distribution-v13.md) for ten matched seeds across the five profiles and four configurations. Keep the 99 cap and current economy settings. The next balance review should compare holding five eligible players with historical album completion, which includes sold players.
