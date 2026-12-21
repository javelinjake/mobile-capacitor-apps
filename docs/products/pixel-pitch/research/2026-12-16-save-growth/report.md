# Pixel Pitch save growth, new to five years

Measured on 2026-12-16 for P3.2 of the game reliability change (2026-12-16-game-reliability), at main accdb669, config version 13. One club per pacing profile played for five years by `pnpm --filter @ld/pixel-pitch-core save-growth 1` (the pacing simulation, with the Gauntlet, Player Requests and club projects on). Sizes are compact JSON, before compression.

## What it shows

- **The club row stays small.** Without unseen news, the club state is 3 KB new and 16 to 24 KB at five years. The parts that grow are trophies (about 2 KB a year), arcade records (about 1.7 KB a year) and the album (flat after a month). Everything else is under 0.6 KB at five years. Nothing here needs storage of its own.
- **Unseen news grows only while the player stays away.** The simulation never opens the app, so its news grows to 37 to 63 KB in five years. The app clears news once it is shown (`markNewsSeen`), so a real club carries only what happened since the last visit. A player away for years would come back to a large news block once; it is cleared on that visit.
- **Sync responses stay under budget.** State plus cards plus news: 5 KB new, 57 to 92 KB at five years with five years of unseen news, about 20 to 30 KB for a player who visits. Under the 100 KB budget in [device budgets](../../reference/DEVICE-BUDGETS.md).
- **Cards are capped.** 65 rows at most (the bench limit), 4 KB.
- **Saved reports are capped.** 60 kept plus up to 10 favourites: about 70 rows, 430 to 460 KB per club, reached in the first month and flat after.
- **Fixture rows grow without limit.** About 2,920 league matches a year, about 1 KB each: 2.3 to 2.7 MB a year and 12 to 15 MB per club after five years. Nothing reads a fixture once it is out of the recent list, the current season's table rebuild and a recent revision. This is the one store that needs a decision: see the [fixture retention proposal](../../changes/2026-12-16-fixture-retention.md).

## Not measured here

- **Careers, shirts and pending reports** are settled by the api from saved reports, which the simulation does not run, so they show as empty. Careers are held per footballer (at most 65 cards), so they are bounded by the squad, not by age; measure them on a real five-year save before deciding anything.
- **Ledger rows** (one per coin or gem change) are written by the api, not the simulation. They grow with play like fixtures do and are the audit of every grant, so they are kept; their size should be measured on staging.
- **Network bytes after compression.** The figures are uncompressed JSON; gzip or Brotli on the wire is typically several times smaller.

## The tables

Five years of each pacing profile, 1 club each, with the Gauntlet, Player Requests and club projects on. Sizes in KB of compact JSON (before compression), averaged over the clubs. Made by `pnpm --filter @ld/pixel-pitch-core save-growth`.

### idle only (2 visits a day, never plays)

| Age | Club state | Unseen news | Sync response | Cards (rows) | Cards KB | Fixtures (rows) | Fixtures KB | Reports kept (rows) | Reports KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| new | 3.1 | 0.2 | 5.0 | 24 | 1.5 | 9 | 7.3 | 18 | 112.6 |
| 30 days | 5.8 | 1.3 | 11.3 | 65 | 4.0 | 251 | 193.4 | 70 | 429.0 |
| 90 days | 6.7 | 3.0 | 13.9 | 65 | 4.1 | 731 | 586.1 | 70 | 427.1 |
| 1 year | 7.3 | 9.1 | 20.7 | 65 | 4.1 | 2931 | 2332.4 | 70 | 427.1 |
| 3 years | 11.9 | 23.9 | 40.1 | 65 | 4.2 | 8771 | 8119.1 | 70 | 427.1 |
| 5 years | 15.7 | 36.6 | 56.7 | 65 | 4.2 | 14611 | 14108.8 | 70 | 427.1 |

Club state by part (KB):

| Age | album | chances | cups | league | trophies |
| --- | --- | --- | --- | --- | --- |
| new | 0.2 | 0.1 | 0.2 | 0.5 | 0.0 |
| 30 days | 1.5 | 0.7 | 0.4 | 0.5 | 0.4 |
| 90 days | 1.7 | 0.7 | 0.7 | 0.5 | 0.8 |
| 1 year | 1.7 | 0.7 | 0.3 | 0.5 | 1.8 |
| 3 years | 1.7 | 0.7 | 0.5 | 0.5 | 6.0 |
| 5 years | 1.7 | 0.7 | 0.8 | 0.5 | 9.6 |

Every other part, in bytes at five years: accountBonusClaimed 5, ads 228, allComers 4, arcade 84, badges 2, calendar 49, careers 2, challenge 48, coins 8, counts 126, daily 276, energy 22, extraPacks 23, formation 5, friendlies 40, grounds 132, idle 220, kickoffs 20, kits 2, lastSyncAt 13, lineup 28, live 4, locked 2, look 52, packsOpened 5, pass 61, pendingPack 4, perks 31, pity 2, played 138, positionPacks 23, proPacks 23, projects 38, quests 30, signings 23, starPacks 1, starterOffer 38, ticket 4, ticketsIssued 1, tokens 3, transfers 68, warmupTriedFor 2.

### casual (3 visits, average skill)

| Age | Club state | Unseen news | Sync response | Cards (rows) | Cards KB | Fixtures (rows) | Fixtures KB | Reports kept (rows) | Reports KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| new | 3.2 | 0.2 | 5.4 | 29 | 1.8 | 9 | 7.0 | 18 | 112.6 |
| 30 days | 6.2 | 1.5 | 12.0 | 65 | 4.0 | 251 | 201.0 | 70 | 437.4 |
| 90 days | 7.9 | 3.9 | 16.0 | 65 | 4.1 | 731 | 615.2 | 70 | 438.1 |
| 1 year | 10.5 | 12.4 | 27.2 | 65 | 4.1 | 2931 | 2382.3 | 70 | 438.1 |
| 3 years | 18.2 | 32.0 | 54.6 | 65 | 4.2 | 8771 | 8236.8 | 70 | 438.1 |
| 5 years | 24.0 | 49.9 | 78.2 | 65 | 4.2 | 14611 | 14103.0 | 70 | 438.1 |

Club state by part (KB):

| Age | album | arcade | cups | league | trophies |
| --- | --- | --- | --- | --- | --- |
| new | 0.2 | 0.2 | 0.2 | 0.5 | 0.0 |
| 30 days | 1.6 | 0.9 | 0.4 | 0.5 | 0.4 |
| 90 days | 1.7 | 1.7 | 0.7 | 0.5 | 0.8 |
| 1 year | 1.7 | 3.6 | 0.3 | 0.5 | 1.9 |
| 3 years | 1.7 | 6.5 | 0.5 | 0.5 | 6.4 |
| 5 years | 1.7 | 8.4 | 0.8 | 0.5 | 10.0 |

Every other part, in bytes at five years: accountBonusClaimed 5, ads 228, allComers 4, badges 2, calendar 49, careers 2, challenge 48, chances 2, coins 8, counts 204, daily 357, energy 34, extraPacks 23, formation 5, friendlies 40, grounds 145, idle 220, kickoffs 20, kits 2, lastSyncAt 13, lineup 27, live 4, locked 2, look 52, packsOpened 5, pass 61, pendingPack 4, perks 31, pity 2, played 166, positionPacks 23, proPacks 23, projects 38, quests 30, signings 23, starPacks 1, starterOffer 38, ticket 4, ticketsIssued 4, tokens 3, transfers 68, warmupTriedFor 5.

### casual who watches every ad

| Age | Club state | Unseen news | Sync response | Cards (rows) | Cards KB | Fixtures (rows) | Fixtures KB | Reports kept (rows) | Reports KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| new | 3.0 | 0.2 | 5.2 | 29 | 1.8 | 9 | 7.2 | 18 | 113.0 |
| 30 days | 6.1 | 1.5 | 11.8 | 65 | 4.0 | 251 | 205.9 | 70 | 439.3 |
| 90 days | 7.7 | 4.2 | 16.1 | 65 | 4.1 | 731 | 628.6 | 70 | 439.3 |
| 1 year | 10.1 | 12.6 | 27.0 | 65 | 4.1 | 2931 | 2338.1 | 70 | 439.3 |
| 3 years | 16.0 | 31.0 | 51.3 | 65 | 4.2 | 8771 | 7081.0 | 70 | 439.3 |
| 5 years | 20.6 | 48.2 | 73.2 | 65 | 4.2 | 14611 | 11839.4 | 70 | 439.3 |

Club state by part (KB):

| Age | album | arcade | cups | league | trophies |
| --- | --- | --- | --- | --- | --- |
| new | 0.2 | 0.1 | 0.2 | 0.5 | 0.0 |
| 30 days | 1.6 | 0.8 | 0.4 | 0.5 | 0.4 |
| 90 days | 1.7 | 1.5 | 0.7 | 0.5 | 0.8 |
| 1 year | 1.7 | 3.4 | 0.3 | 0.5 | 1.7 |
| 3 years | 1.7 | 6.2 | 0.5 | 0.5 | 4.5 |
| 5 years | 1.7 | 8.1 | 0.8 | 0.5 | 7.1 |

Every other part, in bytes at five years: accountBonusClaimed 5, ads 204, allComers 4, badges 2, calendar 49, careers 2, challenge 48, chances 2, coins 8, counts 203, daily 357, energy 34, extraPacks 23, formation 5, friendlies 40, grounds 145, idle 220, kickoffs 20, kits 2, lastSyncAt 13, lineup 27, live 4, locked 2, look 52, packsOpened 5, pass 61, pendingPack 4, perks 31, pity 2, played 170, positionPacks 23, proPacks 23, projects 38, quests 30, signings 23, starPacks 1, starterOffer 38, ticket 4, ticketsIssued 4, tokens 3, transfers 68, warmupTriedFor 5.

### engaged and skilled (6 visits)

| Age | Club state | Unseen news | Sync response | Cards (rows) | Cards KB | Fixtures (rows) | Fixtures KB | Reports kept (rows) | Reports KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| new | 3.2 | 0.2 | 5.5 | 31 | 1.9 | 9 | 7.7 | 18 | 121.3 |
| 30 days | 6.4 | 2.0 | 12.6 | 65 | 4.0 | 252 | 219.1 | 70 | 462.5 |
| 90 days | 7.9 | 4.7 | 16.8 | 65 | 4.1 | 732 | 646.1 | 70 | 460.4 |
| 1 year | 10.9 | 15.8 | 30.9 | 65 | 4.1 | 2932 | 2702.2 | 70 | 460.4 |
| 3 years | 18.5 | 39.9 | 62.8 | 65 | 4.2 | 8772 | 9007.8 | 70 | 460.4 |
| 5 years | 24.4 | 63.1 | 91.9 | 65 | 4.2 | 14612 | 15350.1 | 70 | 460.4 |

Club state by part (KB):

| Age | album | arcade | cups | trophies |
| --- | --- | --- | --- | --- |
| new | 0.3 | 0.2 | 0.2 | 0.0 |
| 30 days | 1.6 | 1.1 | 0.4 | 0.4 |
| 90 days | 1.7 | 1.7 | 0.7 | 0.8 |
| 1 year | 1.7 | 3.7 | 0.3 | 2.1 |
| 3 years | 1.7 | 6.7 | 0.5 | 6.6 |
| 5 years | 1.7 | 8.6 | 0.8 | 10.3 |

Every other part, in bytes at five years: accountBonusClaimed 5, ads 227, allComers 4, badges 2, calendar 49, careers 2, challenge 48, chances 2, coins 8, counts 205, daily 357, energy 34, extraPacks 23, formation 5, friendlies 40, grounds 145, idle 220, kickoffs 20, kits 2, lastSyncAt 13, league 507, lineup 28, live 4, locked 2, look 52, packsOpened 5, pass 61, pendingPack 4, perks 31, pity 1, played 162, positionPacks 23, proPacks 23, projects 38, quests 30, signings 23, starPacks 1, starterOffer 38, ticket 4, ticketsIssued 5, tokens 2, transfers 68, warmupTriedFor 5.

