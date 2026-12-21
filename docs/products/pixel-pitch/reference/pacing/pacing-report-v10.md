# Pixel Pitch pacing report, config version 10 (11 December 2026)

Summary: Pacing simulation at config version 10, with the Gauntlet's first numbers.

Simulated clubs playing the default config (`game-config-v10.json`, in this folder), from `pnpm --filter @ld/pixel-pitch-core pacing`.

### The opening run (40 clubs a profile, run of 20, gate 30)

| Profile | Promoted inside the run | Matches to go up | Minutes of play to go up | Gems on kick-offs |
| --- | --- | --- | --- | --- |
| quick (skips matches, misses moments) | 39/40 | 13 | 20 | 0 |
| average | 39/40 | 12 | 36 | 0 |
| skilled, watches every match | 40/40 | 12 | 55 | 0 |
| pays gems to kick off after the run | 40/40 | 12 | 36 | 0 |

Pacing: 5 clubs a profile, 365 days, config version 10.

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
| Level cups won in 365 days | 13.8 |
| All-Comers runs played, and wins a run | 0.0, NaN |
| Where the clubs are on day 90 | G, G, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+6, G+6, G+6, G+6, G+6 |
| Where the clubs are on day 365 | G+13, G+14, G+14, G+14, G+14 |

### casual (3 visits, average skill)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 25 (5/5: 24 to 26) |
| Reaches Grand League | day 70 (5/5: 69 to 71) |
| Reaches Grand League, title 1 | day 82 (5/5: 80 to 83) |
| Reaches Grand League, title 3 | day 108 (5/5: 107 to 110) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.4 / 97.3 / 98.2 / 99.0 / 99.0 |
| First 99 | day 24 (5/5: 19 to 60) |
| Three 99s | day 72 (5/5: 48 to 119) |
| All five 99s | day 139 (5/5: 127 to 151) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 14,274 / 21,953 / 24,161 / 29,800 / 41,505 |
| Packs opened a day | 10.9 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 10.2 / 16.0 / 24.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 0 (5/5: 0 to 2); 1.0 / 2.0 / 3.0 / 4.6 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 6 to 9); 0.2 / 1.6 / 2.0 / 4.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 15 (5/5: 12 to 18); 0.0 / 1.0 / 2.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 10 (5/5: 8 to 14); 0.0 / 1.0 / 2.0 / 4.0 |
| Level cups won in 365 days | 16.0 |
| All-Comers runs played, and wins a run | 20.8, 0.0 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+15 |

### casual who watches every ad

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 7 (5/5: 7 to 8) |
| Reaches Stadium League 5 | day 25 (5/5: 23 to 26) |
| Reaches Grand League | day 70 (5/5: 68 to 72) |
| Reaches Grand League, title 1 | day 82 (5/5: 79 to 84) |
| Reaches Grand League, title 3 | day 108 (5/5: 106 to 111) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 93.9 / 96.8 / 98.1 / 99.0 / 99.0 |
| First 99 | day 20 (5/5: 12 to 46) |
| Three 99s | day 58 (5/5: 46 to 82) |
| All five 99s | day 137 (5/5: 123 to 152) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 20,119 / 33,583 / 43,987 / 54,953 / 69,034 |
| Packs opened a day | 12.0 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 16.6 / 24.2 / 28.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 1); 1.8 / 2.2 / 4.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 3 (5/5: 2 to 4); 1.0 / 2.0 / 3.0 / 5.0 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 6 (5/5: 5 to 14); 0.8 / 1.4 / 3.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 7 to 8); 0.0 / 2.0 / 3.0 / 5.0 |
| Level cups won in 365 days | 15.6 |
| All-Comers runs played, and wins a run | 23.0, 0.0 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+16 |

### engaged and skilled (6 visits)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 7 (5/5: 7 to 7) |
| Reaches Stadium League 5 | day 23 (5/5: 23 to 24) |
| Reaches Grand League | day 67 (5/5: 66 to 67) |
| Reaches Grand League, title 1 | day 78 (5/5: 77 to 79) |
| Reaches Grand League, title 3 | day 103 (5/5: 103 to 104) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.9 / 98.0 / 98.2 / 99.0 / 99.0 |
| First 99 | day 19 (5/5: 17 to 28) |
| Three 99s | day 51 (5/5: 49 to 60) |
| All five 99s | day 115 (5/5: 90 to 138) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 16,349 / 25,637 / 28,772 / 37,649 / 46,982 |
| Packs opened a day | 13.1 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 12.2 / 18.8 / 26.0 |
| Physio Room: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 1 (5/5: 0 to 2); 1.0 / 2.2 / 3.0 / 5.0 |
| Training Ground: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 7 (5/5: 5 to 9); 0.4 / 1.4 / 2.6 / 4.6 |
| Manager's Office: first built, then level on day 7 / 30 / 90 / 365 (of 4) | day 16 (5/5: 14 to 18); 0.0 / 1.2 / 2.0 / 4.0 |
| Youth Academy: first built, then level on day 7 / 30 / 90 / 365 (of 5) | day 10 (5/5: 9 to 12); 0.0 / 1.2 / 2.4 / 4.4 |
| Level cups won in 365 days | 18.2 |
| All-Comers runs played, and wins a run | 22.2, 0.0 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+2 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+16, G+16, G+16, G+16, G+16 |

