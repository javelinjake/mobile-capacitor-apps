# Pixel Pitch pacing report, config version 11 (11 December 2026)

Summary: Pacing simulation at config version 11, Gauntlet on.

Simulated clubs playing the default config with the Gauntlet switched on, from `pnpm --filter @ld/pixel-pitch-core pacing`. For the same run without it: `PACING_CONFIG='{"gauntlet":{"enabled":false}}'`.

### The opening run (40 clubs a profile, run of 20, gate 30)

| Profile | Promoted inside the run | Matches to go up | Minutes of play to go up | Gems on kick-offs |
| --- | --- | --- | --- | --- |
| quick (skips matches, misses moments) | 39/40 | 13 | 20 | 0 |
| average | 39/40 | 12 | 36 | 0 |
| skilled, watches every match | 40/40 | 12 | 55 | 0 |
| pays gems to kick off after the run | 40/40 | 12 | 36 | 0 |

Pacing: 5 clubs a profile, 365 days, config version 11, the Gauntlet on.

### idle only (2 visits a day, never plays)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 28 (5/5: 27 to 28) |
| Reaches Grand League | day 77 (5/5: 75 to 77) |
| Reaches Grand League, title 1 | day 89 (5/5: 88 to 90) |
| Reaches Grand League, title 3 | day 118 (5/5: 116 to 119) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 93.8 / 95.6 / 98.2 / 98.9 / 99.0 |
| First 99 | day 27 (5/5: 17 to 50) |
| Three 99s | day 76 (5/5: 64 to 96) |
| All five 99s | day 149 (5/5: 71 to 184) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 11,021 / 16,662 / 19,931 / 23,060 / 32,870 |
| Packs opened a day | 10.1 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 8.4 / 12.2 / 19.8 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 2 (5/5: 1 to 2); 1.0 / 2.0 / 3.0 / 4.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 9 (5/5: 6 to 9); 0.2 / 1.0 / 2.0 / 4.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 18 (5/5: 12 to 20); 0.0 / 1.0 / 2.0 / 3.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 10 (5/5: 9 to 12); 0.0 / 1.0 / 2.0 / 3.6 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | not reached; 0.0 / 0.0 / 0.0 / 0.0 |
| Level cups won in 365 days | 13.8 |
| All-Comers runs played, and wins a run | 0.0, NaN |
| Gauntlet | never plays it |
| Coins in the bank on day 90 / 365 | 35,645 / 177,024 |
| Where the clubs are on day 90 | G, G, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+6, G+6, G+6, G+6, G+6 |
| Where the clubs are on day 365 | G+13, G+14, G+14, G+14, G+14 |

### casual (3 visits, average skill)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 24 (5/5: 23 to 25) |
| Reaches Grand League | day 69 (5/5: 69 to 71) |
| Reaches Grand League, title 1 | day 81 (5/5: 80 to 83) |
| Reaches Grand League, title 3 | day 107 (5/5: 106 to 109) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.7 / 97.1 / 98.2 / 99.0 / 99.0 |
| First 99 | day 16 (5/5: 14 to 29) |
| Three 99s | day 51 (5/5: 31 to 69) |
| All five 99s | day 143 (5/5: 94 to 164) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 18,518 / 28,266 / 34,381 / 41,659 / 49,485 |
| Packs opened a day | 11.5 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 13.4 / 19.8 / 26.2 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 0 (5/5: 0 to 2); 1.0 / 2.0 / 3.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 5 (5/5: 5 to 6); 1.0 / 2.0 / 3.0 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 14 (5/5: 12 to 15); 0.0 / 1.0 / 2.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 8 (5/5: 8 to 10); 0.0 / 1.8 / 2.6 / 5.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 16 (5/5: 15 to 19); 0.0 / 1.0 / 2.4 / 6.0 |
| Level cups won in 365 days | 14.8 |
| All-Comers runs played, and wins a run | 23.6, 3.6 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 55 · 0 · 0 / 64 · 0 · 0 / 67 · 0 · 0 / 59 · 0 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 30,200 (14%) / 37,200 (12%) / 37,200 (11%) / 40,800 (12%) |
| Gauntlet minutes of play that week | 152 / 163 / 159 / 158 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 26 (4/5: 1 to 42) |
| Coins in the bank on day 90 / 365 | 85,406 / 376,138 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+15 |

### casual who watches every ad

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 25 (5/5: 23 to 25) |
| Reaches Grand League | day 70 (5/5: 68 to 70) |
| Reaches Grand League, title 1 | day 81 (5/5: 79 to 82) |
| Reaches Grand League, title 3 | day 107 (5/5: 106 to 109) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.6 / 97.3 / 98.0 / 98.9 / 99.0 |
| First 99 | day 16 (5/5: 11 to 23) |
| Three 99s | day 52 (5/5: 48 to 121) |
| All five 99s | day 136 (5/5: 110 to 148) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 25,146 / 40,273 / 51,736 / 63,331 / 78,115 |
| Packs opened a day | 12.5 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 18.2 / 25.2 / 28.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 1); 1.8 / 2.4 / 4.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 3 (5/5: 2 to 5); 1.0 / 2.0 / 3.2 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 6 (5/5: 5 to 10); 0.6 / 1.6 / 3.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 8 (5/5: 7 to 8); 0.0 / 2.0 / 3.0 / 5.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 13 (5/5: 12 to 15); 0.0 / 1.6 / 3.2 / 10.0 |
| Level cups won in 365 days | 18.0 |
| All-Comers runs played, and wins a run | 23.6, 3.7 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 56 · 0 · 0 / 66 · 0 · 0 / 68 · 0 · 0 / 67 · 0 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 30,200 (10%) / 37,200 (8%) / 38,800 (8%) / 46,800 (8%) |
| Gauntlet minutes of play that week | 155 / 161 / 156 / 171 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 22 (4/5: 1 to 39) |
| Coins in the bank on day 90 / 365 | 130,588 / 3,139,549 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+15 |

### engaged and skilled (6 visits)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 7 (5/5: 7 to 7) |
| Reaches Stadium League 5 | day 23 (5/5: 23 to 24) |
| Reaches Grand League | day 67 (5/5: 66 to 67) |
| Reaches Grand League, title 1 | day 78 (5/5: 77 to 79) |
| Reaches Grand League, title 3 | day 103 (5/5: 102 to 104) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 95.7 / 98.0 / 98.1 / 99.0 / 99.0 |
| First 99 | day 12 (5/5: 10 to 14) |
| Three 99s | day 44 (5/5: 37 to 92) |
| All five 99s | day 107 (5/5: 90 to 124) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 28,382 / 43,524 / 49,414 / 53,852 / 67,370 |
| Packs opened a day | 15.3 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 17.4 / 24.2 / 28.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 1); 1.4 / 2.4 / 4.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 4 (5/5: 2 to 5); 1.0 / 2.0 / 3.0 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 10 (5/5: 6 to 12); 0.2 / 2.0 / 3.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 7 to 8); 0.0 / 2.0 / 3.0 / 5.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 14 (5/5: 12 to 14); 0.0 / 1.6 / 3.0 / 9.0 |
| Level cups won in 365 days | 19.6 |
| All-Comers runs played, and wins a run | 21.8, 4.0 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 86 · 60 · 7 / 95 · 67 · 0 / 99 · 72 · 0 / 71 · 57 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 94,440 (30%) / 101,400 (26%) / 113,800 (26%) / 126,000 (27%) |
| Gauntlet minutes of play that week | 561 / 544 / 554 / 544 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 3 (3/5: 1 to 10) |
| Coins in the bank on day 90 / 365 | 138,865 / 1,912,424 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+2, G+2 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+16, G+16, G+16, G+16, G+16 |

