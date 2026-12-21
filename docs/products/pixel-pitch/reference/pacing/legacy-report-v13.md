# Pixel Pitch late-game report: Player Requests and club projects (15 December 2026)

Summary: A year of five late-game profiles under four configs (the game as it was, requests alone, projects alone, both), for M9's economy check of M7 and M8.

Run `pnpm --filter @ld/pixel-pitch-core pacing:legacy 365 3` at `2791c4ae` plus the simulator changes in the same commit. Three clubs a profile: read the days as rough. The profiles are the [v13 report](pacing-report-v13.md)'s casual, casual-with-every-ad and engaged players, with habits added in `scripts/pacing-legacy-sim.ts`. Each takes its turn at requests and projects after the stands, buildings and transfer list on a visit.

## What it shows

- **Early progress is unchanged.** First promotion is the same as the game as it was in every profile; requests open only at Floodlit League 2 and projects only after the stands.
- **Stands are not held up.** Requests put stand completion back by two days for the casual player and eleven for the engaged saver who also requests copies (day 323 to 334). Projects open only after the stands, so they never delay one.
- **Requests help a deliberate builder without making top cards trivial.** The engaged saver reached five 99s ten days sooner (126 to 116) with 23 requests in the year. No profile got its whole line-up to the top star in a year with or without requests. Most managers make few requests: a request uses one of the day's two signings, and a profile that already buys from the list has none left (8 in a year). One who turns down list players that would not help makes more (14). The collector made one: its bench was full whenever a missing album player came up.
- **Rich clubs now have something to spend on.** Clubs that finished their stands put 1.5 to 4.9 million coins into 17 to 51 projects. The casual player who watches every ad ends the year with 136,000 to 160,000 coins instead of 2.1 to 2.2 million. The saver built one or two of the dearest.
- **Projects are never needed to compete.** They add nothing to a match. In the simulation, a profile that spends spare coins on projects clears a few fewer Gauntlet rungs (Mixed 61 to 55 at worst), because its policy builds before it buys coin packs. A real manager chooses that order. The cost of the habit is that saving for a project means not buying packs, not anything a project takes away.
- **Days rich with nothing to build** stayed at zero: no profile finished every building in a year, so the measure (250,000 coins, ground finished, nothing going up) never applied. Projects matter for the year after; a longer run is the next check.

## Decision

Keep the starting prices: requests at twice the list price, one a day from Floodlit League 2, counted with the day's signings; projects at 25,000 to 500,000 coins, each further edition 1.5 times the last, at most 4 times. Revisit after the phone playtest if managers find requests unusable because of the shared daily limit.

## The runs

Late game: 3 clubs a profile, 365 days, config version 13, the Gauntlet on. Requests 2× the list price, one a day from tier 5; projects 25,000 / 50,000 / 75,000 / 100,000 / 150,000 / 250,000 / 400,000 / 500,000 coins, ×1.5 an edition up to ×4.

### asks for missing copies, builds with spare coins (casual, every ad)

| | existing game | requests | projects | both |
| --- | --- | --- | --- | --- |
| First promotion | day 1 | day 1 | day 1 | day 1 |
| All five 99s | day 140 | day 147 | day 140 | day 147 |
| Line-up all at the top star | not reached | not reached | not reached | not reached |
| Every stand built in full | day 279 | day 281 | day 279 | day 281 |
| Every building built in full | not reached | not reached | not reached | not reached |
| Gauntlet rungs, last week (Mixed · Nations · Clubs) | 61.3 · 0.0 · 0.0 | 67.0 · 0.0 · 0.0 | 54.7 · 0.0 · 0.0 | 62.0 · 0.0 · 0.0 |
| Coins in the bank at the end | 2,117,520 | 1,767,983 | 156,296 | 159,742 |
| Player Requests made | 0 | 8 | 0 | 8 |
| Club projects built, and coins put in | 0.0, 0 | 0.0, 0 | 45.3, 4,269,867 | 42.3, 3,936,533 |
| Days rich with nothing to build | 0 | 0 | 0 | 0 |

### collector: album players for Nations and Clubs squads (engaged)

| | existing game | requests | projects | both |
| --- | --- | --- | --- | --- |
| First promotion | day 1 | day 1 | day 1 | day 1 |
| All five 99s | day 108 | day 108 | day 108 | day 108 |
| Line-up all at the top star | not reached | not reached | not reached | not reached |
| Every stand built in full | day 323 | day 323 | day 323 | day 323 |
| Every building built in full | not reached | not reached | not reached | not reached |
| Gauntlet rungs, last week (Mixed · Nations · Clubs) | 71.7 · 53.0 · 0.0 | 71.7 · 54.0 · 0.0 | 68.7 · 53.0 · 0.0 | 68.7 · 53.7 · 0.0 |
| Coins in the bank at the end | 710,383 | 809,353 | 158,974 | 175,045 |
| Player Requests made | 0 | 1 | 0 | 1 |
| Club projects built, and coins put in | 0.0, 0 | 0.0, 0 | 17.7, 1,469,867 | 19.0, 1,603,200 |
| Days rich with nothing to build | 0 | 0 | 0 | 0 |

### turns down list players who would not help (casual)

| | existing game | requests | projects | both |
| --- | --- | --- | --- | --- |
| First promotion | day 1 | day 1 | day 1 | day 1 |
| All five 99s | day 161 | day 164 | day 161 | day 164 |
| Line-up all at the top star | not reached | not reached | not reached | not reached |
| Every stand built in full | not reached | not reached | not reached | not reached |
| Every building built in full | not reached | not reached | not reached | not reached |
| Gauntlet rungs, last week (Mixed · Nations · Clubs) | 62.0 · 0.0 · 0.0 | 62.0 · 0.0 · 0.0 | 62.0 · 0.0 · 0.0 | 62.0 · 0.0 · 0.0 |
| Coins in the bank at the end | 346,061 | 444,868 | 346,061 | 444,868 |
| Player Requests made | 0 | 14 | 0 | 14 |
| Club projects built, and coins put in | 0.0, 0 | 0.0, 0 | 0.0, 0 | 0.0, 0 |
| Days rich with nothing to build | 0 | 0 | 0 | 0 |

### spends spare coins on projects (casual, every ad)

| | existing game | requests | projects | both |
| --- | --- | --- | --- | --- |
| First promotion | day 1 | day 1 | day 1 | day 1 |
| All five 99s | day 151 | day 151 | day 151 | day 151 |
| Line-up all at the top star | not reached | not reached | not reached | not reached |
| Every stand built in full | day 266 | day 266 | day 266 | day 266 |
| Every building built in full | not reached | not reached | not reached | not reached |
| Gauntlet rungs, last week (Mixed · Nations · Clubs) | 67.3 · 0.0 · 0.0 | 67.3 · 0.0 · 0.0 | 65.3 · 0.0 · 0.0 | 65.3 · 0.0 · 0.0 |
| Coins in the bank at the end | 2,214,266 | 2,214,266 | 136,322 | 136,322 |
| Player Requests made | 0 | 0 | 0 | 0 |
| Club projects built, and coins put in | 0.0, 0 | 0.0, 0 | 51.0, 4,869,867 | 51.0, 4,869,867 |
| Days rich with nothing to build | 0 | 0 | 0 | 0 |

### saves for the dearest projects (engaged)

| | existing game | requests | projects | both |
| --- | --- | --- | --- | --- |
| First promotion | day 1 | day 1 | day 1 | day 1 |
| All five 99s | day 126 | day 116 | day 126 | day 116 |
| Line-up all at the top star | not reached | not reached | not reached | not reached |
| Every stand built in full | day 323 | day 334 | day 323 | day 334 |
| Every building built in full | not reached | not reached | not reached | not reached |
| Gauntlet rungs, last week (Mixed · Nations · Clubs) | 74.3 · 54.7 · 0.0 | 71.3 · 55.0 · 0.0 | 73.0 · 54.7 · 0.0 | 71.3 · 55.0 · 0.0 |
| Coins in the bank at the end | 891,554 | 1,020,748 | 359,837 | 547,666 |
| Player Requests made | 0 | 23 | 0 | 23 |
| Club projects built, and coins put in | 0.0, 0 | 0.0, 0 | 1.7, 1,000,000 | 1.3, 750,000 |
| Days rich with nothing to build | 0 | 0 | 0 | 0 |

