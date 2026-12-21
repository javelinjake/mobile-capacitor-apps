# Pixel Pitch pacing report, config version 12 (11 December 2026)

Summary: Pacing simulation at config version 12: Gauntlet on, 60-place bench. Coin banks on day 365 per profile.

Simulated clubs playing the default config with the Gauntlet switched on and a 60-place bench, from `pnpm --filter @ld/pixel-pitch-core pacing`. For the same run without it: `PACING_CONFIG='{"gauntlet":{"enabled":false}}'`.


### The opening run (40 clubs a profile, run of 20, gate 30)

| Profile | Promoted inside the run | Matches to go up | Minutes of play to go up | Gems on kick-offs |
| --- | --- | --- | --- | --- |
| quick (skips matches, misses moments) | 39/40 | 13 | 20 | 0 |
| average | 39/40 | 12 | 36 | 0 |
| skilled, watches every match | 40/40 | 12 | 55 | 0 |
| pays gems to kick off after the run | 40/40 | 12 | 36 | 0 |

Pacing: 5 clubs a profile, 365 days, config version 12, the Gauntlet on.

### idle only (2 visits a day, never plays)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 28 (5/5: 27 to 28) |
| Reaches Grand League | day 77 (5/5: 75 to 77) |
| Reaches Grand League, title 1 | day 89 (5/5: 87 to 91) |
| Reaches Grand League, title 3 | day 118 (5/5: 116 to 120) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 93.7 / 96.1 / 98.2 / 98.7 / 99.0 |
| First 99 | day 30 (5/5: 19 to 36) |
| Three 99s | day 73 (5/5: 60 to 96) |
| All five 99s | day 196 (5/5: 84 to 207) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 9,927 / 13,526 / 15,708 / 20,233 / 26,885 |
| Packs opened a day | 10.1 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 6.6 / 9.4 / 12.8 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 2 (5/5: 1 to 3); 1.0 / 2.0 / 2.0 / 3.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 9 (5/5: 7 to 12); 0.0 / 1.0 / 1.8 / 3.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 22 (5/5: 20 to 25); 0.0 / 1.0 / 1.0 / 2.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 14 (5/5: 10 to 17); 0.0 / 1.0 / 1.8 / 2.6 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | not reached; 0.0 / 0.0 / 0.0 / 0.0 |
| Level cups won in 365 days | 12.8 |
| All-Comers runs played, and wins a run | 0.0, NaN |
| Gauntlet | never plays it |
| Coins in the bank on day 90 / 365 | 24,047 / 69,087 |
| Where the clubs are on day 90 | G, G, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+6, G+6, G+6, G+6, G+6 |
| Where the clubs are on day 365 | G+13, G+14, G+14, G+14, G+14 |

### casual (3 visits, average skill)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 24 (5/5: 23 to 25) |
| Reaches Grand League | day 69 (5/5: 68 to 70) |
| Reaches Grand League, title 1 | day 80 (5/5: 80 to 82) |
| Reaches Grand League, title 3 | day 107 (5/5: 107 to 108) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.6 / 97.0 / 97.8 / 99.0 / 99.0 |
| First 99 | day 21 (5/5: 18 to 30) |
| Three 99s | day 69 (5/5: 33 to 94) |
| All five 99s | day 132 (5/5: 126 to 171) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 16,948 / 23,870 / 27,619 / 36,778 / 45,343 |
| Packs opened a day | 11.4 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 11.4 / 17.4 / 24.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 0 (5/5: 0 to 2); 1.0 / 2.0 / 3.0 / 4.8 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 5 to 7); 0.4 / 1.4 / 2.6 / 4.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 14 (5/5: 13 to 20); 0.0 / 1.0 / 2.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 11 (5/5: 8 to 12); 0.0 / 1.2 / 2.0 / 4.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 18 (5/5: 17 to 21); 0.0 / 1.0 / 2.0 / 5.0 |
| Level cups won in 365 days | 15.0 |
| All-Comers runs played, and wins a run | 33.2, 3.5 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 53 · 0 · 0 / 65 · 0 · 0 / 66 · 0 · 0 / 55 · 0 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 30,200 (17%) / 37,200 (14%) / 37,200 (13%) / 34,800 (11%) |
| Gauntlet minutes of play that week | 147 / 162 / 157 / 148 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 1 (5/5: 1 to 4) |
| Coins in the bank on day 90 / 365 | 56,135 / 265,242 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+15 |

### casual who watches every ad

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 25 (5/5: 23 to 26) |
| Reaches Grand League | day 71 (5/5: 68 to 72) |
| Reaches Grand League, title 1 | day 83 (5/5: 79 to 84) |
| Reaches Grand League, title 3 | day 109 (5/5: 106 to 111) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 95.1 / 97.2 / 98.2 / 99.0 / 99.0 |
| First 99 | day 36 (5/5: 11 to 51) |
| Three 99s | day 43 (5/5: 34 to 98) |
| All five 99s | day 133 (5/5: 110 to 167) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 23,239 / 35,449 / 44,490 / 57,298 / 74,735 |
| Packs opened a day | 12.5 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 16.0 / 23.4 / 28.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 1); 1.6 / 2.0 / 3.4 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 3 (5/5: 2 to 4); 1.0 / 1.8 / 3.0 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 10 (5/5: 5 to 12); 0.2 / 1.2 / 3.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 8 (5/5: 7 to 8); 0.0 / 1.8 / 3.0 / 5.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 14 (5/5: 12 to 16); 0.0 / 1.0 / 3.0 / 9.0 |
| Level cups won in 365 days | 16.0 |
| All-Comers runs played, and wins a run | 31.6, 3.6 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 54 · 0 · 0 / 64 · 0 · 0 / 67 · 0 · 0 / 59 · 0 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 30,200 (11%) / 35,800 (9%) / 38,800 (8%) / 40,600 (8%) |
| Gauntlet minutes of play that week | 149 / 155 / 157 / 161 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 3 (5/5: 1 to 4) |
| Coins in the bank on day 90 / 365 | 124,025 / 2,337,252 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+14, G+15, G+15, G+15, G+15 |

### engaged and skilled (6 visits)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 7 (5/5: 7 to 7) |
| Reaches Stadium League 5 | day 23 (5/5: 23 to 23) |
| Reaches Grand League | day 67 (5/5: 66 to 67) |
| Reaches Grand League, title 1 | day 78 (5/5: 77 to 78) |
| Reaches Grand League, title 3 | day 103 (5/5: 103 to 104) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 95.0 / 98.0 / 98.6 / 99.0 / 99.0 |
| First 99 | day 14 (5/5: 9 to 18) |
| Three 99s | day 53 (5/5: 42 to 57) |
| All five 99s | day 106 (5/5: 85 to 113) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 25,781 / 38,824 / 42,631 / 49,127 / 61,883 |
| Packs opened a day | 15.3 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 15.2 / 22.2 / 28.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 1); 1.0 / 2.4 / 3.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 4 (5/5: 3 to 7); 0.8 / 2.0 / 3.0 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 11 (5/5: 8 to 11); 0.0 / 1.6 / 2.6 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 7 to 7); 0.0 / 1.8 / 3.0 / 5.0 |
| Tactics Room: first built, then level on day 7 / 30 / 90 / 365 (of 10) | day 14 (5/5: 11 to 15); 0.0 / 1.6 / 3.0 / 7.0 |
| Level cups won in 365 days | 15.6 |
| All-Comers runs played, and wins a run | 29.8, 3.6 |
| Gauntlet rungs cleared in the week of day 30 / 90 / 180 / 365 (Mixed · Nations · Clubs) | 88 · 59 · 9 / 93 · 67 · 0 / 97 · 67 · 0 / 72 · 55 · 0 |
| Gauntlet coins that week, and its share of the week's coins | 98,040 (33%) / 101,400 (28%) / 107,400 (26%) / 123,600 (28%) |
| Gauntlet minutes of play that week | 580 / 543 / 534 / 563 |
| Nations ladder first open, Clubs ladder first open | day 0 (5/5: 0 to 0); day 1 (5/5: 1 to 26) |
| Coins in the bank on day 90 / 365 | 103,772 / 849,190 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+2, G+2 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+16, G+16, G+16, G+16 |

