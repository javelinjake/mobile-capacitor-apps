# Pixel Pitch: the long game, handover

Summary: What was built from the long-game plan, milestone by milestone.

What was built from [the long-game plan](../archive/2026-11-30-the-long-game.md), milestone by milestone, on branch `feat/pixel-pitch-long-game`, one commit per
milestone, nothing pushed. This file is filled in as each milestone lands; the plan and the reasons are in
[the long-game plan](../archive/2026-11-30-the-long-game.md).

## Run it

```bash
pnpm --filter @ld/app-pixel-pitch dev                       # the app with the mock api, everything offline
pnpm --filter @ld/pixel-pitch-core pacing [days] [clubs]    # the pacing report below (365 days, 5 clubs a profile)
PACING_CONFIG='{"league":{"rivalMaxRating":105}}' pnpm --filter @ld/pixel-pitch-core pacing   # try numbers
pnpm db:dev && pnpm --filter @ld/api-pixel-pitch test:integration
pnpm --filter @ld/app-pixel-pitch test:e2e
```

Art: `apps/pixel-pitch/art/.venv` (git-ignored) has Pillow and NumPy for `gen.py`. It reproduces every committed sprite
pixel for pixel, so new art is generated, the new files copied into `art/source/sprites/`, then
`pnpm --filter @ld/app-pixel-pitch art:build`.

## What is built

- **M1, playtest fixes.** Position packs hold only the chosen position; four position buttons; the 3-2-1 over the
  game at its size, the game held until GO; no text under Keepy-Uppy; the daily penalty challenge ramps over 24 shots
  with less luck as it quickens; the Players list says which filters are on; Club look at `/club/look` from the crest
  and "Wear it now" on a Pass kit.
- **M2, league names.** Park League 3–1, Floodlit League 3–1, Stadium League 5–1, Grand League (titles), from
  `league.levels`; one pack picture per level with the short form written over it by the app.
- **M3, screens.** Lock a player (`/game/lock`, never sold); bench 40; the Players list with search, a Filter sheet,
  sorts, compact rows and chunked drawing; League tabs (Fixtures, Table, Cups, Trophies) and Crew tabs (Crew, Clash,
  Super Computer, Wall, Members) with dots for chests; Your packs.
- **M4, the pacing report.** `pnpm pacing` plays the arcade with the energy there is, buys Position packs with the
  tokens, and reports when each level is reached, the 99s, the line-up average and the coins earned a day.

- **M5, skills.** Every footballer has one of 12 skills (`config-skills.ts`: hand-picked for the 30 Stars and
  Legends in `skills.byPlayer`, drawn from the id for everyone else), unlocking at 3★ and levelling at 4★ and 5★.
  They count everywhere a line-up is scored (`scoreLineup` takes the config: Engine, Sweeper, Overlap, Playmaker,
  Captain, Big game in cups and crew games) and in the goals expected (Poacher, Shot stopper, Wall, through
  `xgFor` / `xgAgainst` on a side, so odds and results agree). Arcade ace, Crowd favourite and Clinical count from
  the line-up that played the last league match (`ClubState.played`, written by the catch-up); Clinical is stamped
  on a Big Chance's ticket (`boost`). One skill twice counts once. Auto pick weighs skills (`skillWorth`) and prefers
  different ones. Merging is not blocked at 99: the card says what the next star unlocks. Snapshots carry skills, so
  crew games use them; a snapshot with no skill is unchanged.

- **M6, odds and the rival cap.** `packs.oddsByLeague` has a row for each of 15 tiers: Park League 3 and 2 as at
  launch, Stars and Legends rarer from Park League 1 (3.6% and 0.6%) climbing a step a tier back to the old top row
  (10% and 2%) at tier 15, the Grand League's third title; never lower on a promotion. `league.rivalMaxRating` 125
  (was 95). `cabinets.positionPacksPerDay`, a daily limit on Position packs, exists and is off. Config version 8.

- **M7, the transfer list and the Pro pack.** Each club its own four named players a day (two Stars, one maybe a
  Legend, and two Pros) at ten times their sell value, two buys a day and two Stars or Legends a week
  (`/game/transfer/buy`); the Pro pack, 8,000 coins, one a day, one Pro or better (`/game/packs/pro`). With both bought
  whenever there are coins to spare, the third 99 comes about a week sooner (casual: day 64, against 72) and all five
  about three weeks sooner (day 154, against 178).
- **M8, stadium stands.** Four stands of seven levels each, built in any order (`/game/stadium/upgrade` with
  `{ stand }`; none named builds the cheapest). The first nine levels taken in turn cost and pay what the old ten-level
  stadium did, and a club's old level converts to stands with the same income (`standsFromLevel`, in `upgradeState`).
  The later levels add 10 coins an hour each: a first try paid the old steps again, and casual income late in the year
  went from about 32,000 to 80,000 a day (the stands paid on top of the climbing bonus). Now a full build is about
  6.4 million coins for 890 coins an hour (was 700), casual income late in the year is about 35,700 a day, and a
  casual club builds 23 of the 28 levels in a year. The stadium page (`/stadium`) draws the ground from above with
  the stands in the club's colours, trees in the Park League and floodlights after.

- **M9, token training, the crew treasury, looks for coins.**
  - Training is paid in coins or tokens (`cards.trainingTokens`, a tenth of the coin price in tokens), the player picks
    on the card; `/game/train` takes `pay`.
  - The crew treasury: members give coins (`/crew/treasury/give`, at least 1,000), the crew's total is on its row
    (`crews.treasury`, migration `20261130_175450_crew_treasury`), and three levels (250,000, 1 million, 3 million)
    put +25%, +50% and +100% on the coins in every crew chest. Only the action changes the total.
  - Looks for coins (`cosmetics.coinLooks`, own state `ClubState.look`, `/game/look/buy` and `/game/look/wear`): pitch
    patterns and a stand banner on the stadium picture, and a crest frame round the club's crest.
  - **Where this differs from the spec:** the treasury's levels only make chests bigger; the crew kit and crew stadium
    picture are not built. Looks are the club's own and need no migration, so a crest frame shows on the player's
    own screens, not to other players (that would need it on the club's identity and on every board). There is no
    ball look.

- **M10, level cups against computer sides.**
  - One cup per league level (`cups.levels`): the Park Shield (3 rounds, once, from the day after the club is first
    seen), then the Floodlit Trophy (4), Stadium Cup (5) and Grand Cup (6), every week. A weekly cup is entered on the
    first visit of the week, from that day, if there are days enough left to play it out; else from next Monday. One
    cup a week, and a club promoted mid-cup finishes the cup it entered, against the sides it entered for.
  - One tie a day, on the crews' (UK) day. The side met is rated from the club's own line-up score when it entered
    (`CupRun.strength`), or the entry league's rival rating if that is higher, plus `firstOffset` (−12), stronger by
    `roundStep` (1.5) a round (set in M13: rated from the tier, a club won its cup nearly every week; see "Final
    numbers"). Ties are big games (the Big game skill counts). A round won pays `roundCoins` times the round, and Pass
    XP; the final adds the winner's rewards and a trophy (`trophies[].cup`).
  - The player presses Play on the day (`/cup/play-tie`); a tie left is played by the catch-up (`advanceCups` in
    `syncClub`) on the line-up of the next visit, so the server and the offline game agree.
  - A level game goes to a shoot-out (`/cup/shootout/start|finish|skip`): one `'shootout'` ticket, five penalties
    then five saves, replayed by the server. Started and left, it cannot be taken again; it is settled on ratings,
    as is one still level after both, or skipped, or left at midnight (`ratingsChance`: 0.5 + 0.03 a point, 0.2 to
    0.8).
  - App: the League tab's Cups tab, `/cup/shootout`, a League badge while today's tie waits, cup trophies in the
    cabinet, a welcome-back line for ties played while away. Playtest tools: start a cup now, draw today's tie, end
    the cup day.
  - **Where this differs from the plan:** ties live in the club's state (`ClubState.cups`), not as fixtures with a
    `kind: 'cup'`, so there is no `cup_ties` migration and no match replay: the tab shows the score and the result.
    All cup numbers are PLACEHOLDERS until the simulation settles them in M13 (the simulation already plays cups,
    through `syncClub`).

- **M11, real clubs in level cups.**
  - When a club enters a cup (`cupSidesWanted`: about once a week), `mutateClub` looks for other clubs at the same
    league level (`clubs.tier`) and takes each one's newest line-up snapshot, the 60 nearest the cup's middle round
    (`cms/cup/opponents.ts`, one query). Each round meets one of the 3 nearest its rating, within 5 points
    (`cups.real`), never the same club twice, chosen with a weekly salt from the server's secret; otherwise the
    computer side. The run keeps each side's name, crest, kit, rating and line-up (`CupRun.sides`), never an owner.
  - The other player's club is never touched, and nobody is scheduled with anyone: the side is a copy of what it
    fielded when the cup began. The offline game has no other clubs, so it always plays computer sides.
  - Tests: two players (one meets the other, whose club is unchanged, with no owner in the run), and the search over
    20,000 clubs at a level well under a second and a half. No migration and no new index: `clubs.tier` and
    `lineup_snapshots (owner, at)` were already indexed.

- **M12, the All-Comers Cup.**
  - One a week for every club from Park League 1 (`cups.allComers.openTier`), with the week's rule. The rules take
    turns: Under 85, One nation, No Legends, Under 70, Album team, Semi-Pro and below (`cups.allComers.rules`, rule
    kinds `maxRating`, `maxRarity`, `oneNation`, `oneTeam`; checked by `ruleProblems`, auto pick by `ruleAutoPick`).
  - Entering costs 5,000 coins (ledger `all-comers`) and auto picks a cup line-up inside the rule; refused before the
    fee if the squad has no five who meet it. The cup line-up (`ClubState.allComers`) is the club's own, changed at
    `/cup/all-comers/lineup` and saved only when it meets the rule. Its players cannot be sold that week (`in-cup`);
    the next week's first sync lets them go. Players gets an "In a cup line-up" filter.
  - Play until 3 defeats or 7 wins, two ties a day. Each tie meets the entry nearest in strength not met yet (two
    lookups on `cup-entries (week, strength)`), as it was last saved, or a made-up side near the club's strength when
    there is none (`madeUpSide`; the offline game always). The other club's run is untouched. Results are seeded with
    the server's secret. Rewards by wins (`cups.allComers.rewards`, a Star pack only for 7), claimed once the run is
    over or the week has ended; the board shows public parts only.
  - Api: the `cup-entries` owned collection (`writes: 'server'`, unique owner and week; migration
    `20261130_184254_cup_entries`), and `/cup/all-comers`, `/enter`, `/lineup`, `/play`, `/claim`.
  - **Where this differs from the spec:** a level All-Comers tie is settled on ratings, not a shoot-out (the shoot-out
    is tied to the level cup's run); ties are played when the player presses Play, not by the catch-up, so a week
    left unplayed ends with the wins it has; there is no Keepers' week (a rule that changes skills would need the
    match engine to take it). All numbers are PLACEHOLDERS.

- **M13, release pass.** The simulation now plays the All-Comers Cup and counts cups won. It found level cups far too
  easy, so their sides are rated from the club's own strength (M10 above). The spec's open questions are marked
  answered, and [the long-game plan](../archive/2026-11-30-the-long-game.md) has an "As built" section with every place the build differs. Below: what to do before
  release, the migrations, the numbers still provisional, and the final tables.

## Before release

- **Re-save or clear the live `game-config`.** A config saved in a database keeps its old numbers: it is re-parsed
  with defaults, so new sections (skills, market, cups, the All-Comers Cup) arrive, but every number it already holds
  stays as it was saved. That includes the bench (20, now 60), the pack odds (5 rows, now 15), the rival cap (95, now
  125), the stadium (10 levels, now stands) and training costs. Clear the global, or re-save it from the defaults, in
  each environment before release, then check its `version` reads 12 (or whatever `DEFAULT_CONFIG.version` is by then).
- **Run the migrations** below in order (`pnpm cms:migrate` against each database). Both are additive.
- **Settle the PLACEHOLDER numbers** (below) with the pacing report and a playtest, and put the settled ones in the
  config, not the code.
- **Playtest APK:** build one with the "Test APKs" steps in `AGENTS.md` (offline, mock data). Every new action has a
  mock, so the build plays cups, the All-Comers Cup, the transfer list, stands, the treasury and looks offline. The
  playtest tools in Settings now also start a cup, draw today's tie, end the cup day, climb leagues, fill the bench
  and star up the line-up.
- **Telemetry:** new events `cup_tie_played`, `cup_shootout_finished`, `all_comers_entered`, `all_comers_played`
  (with the earlier `super_go_finished` and the rest). Add them to the dashboards before reading the playtest.

## Migrations on this branch

| Migration | What it adds |
| --- | --- |
| `20261130_175450_crew_treasury` | `crews.treasury`, the coins given to a crew (M9) |
| `20261130_184254_cup_entries` | the `cup-entries` collection, one row per club per week, unique (owner, week), index (week, strength) (M12) |

No other milestone needs one: skills, odds, the market, stands, looks and level cups live in config and in the club's
saved state (`ClubState`), which `upgradeState` fills for an older save.

## Numbers still provisional

Every number marked PLACEHOLDER in `core/src/config-*.ts`, chiefly: the 15 pack-odds rows and `rivalMaxRating` 125
(M6); skill values (`config-skills.ts`); transfer prices and limits, the Pro pack (`config-market.ts`); stand costs
and incomes (`config-stadium.ts`); training in tokens, treasury levels and looks' prices; level-cup rounds, ratings
and rewards (`cups.levels`, `firstOffset`, `roundStep`, `cups.real`, the shoot-out's `perPoint`); the All-Comers fee,
rules, `wins`/`losses`, `tiesPerDay` and rewards (`cups.allComers`). The tables below are with these as they are.

## Final numbers (M13)

With everything built and the numbers as they are now: skills, the 15 odds rows, the rival cap at 125, the transfer
list and Pro pack, stands, token training, level cups (with the M13 ratings) and the All-Comers Cup (entered when the
club has twice the fee, two ties a day against made-up sides, as a thin week plays). Level cups are played by the
catch-up, so the simulation takes no shoot-outs: a level tie goes on ratings.

What it says:

- **Level cups:** about 15 won a year, one every three or four weeks. Rated from the league tier (the first build),
  a club won its level cup nearly every week (about 33 a year), because album power lifts squads well past the tier's
  rivals. M13 rates each side from the club's own strength: −12, then +1.5 a round.
- **All-Comers Cup:** a playing club enters about one week in two (the fee is kept for when there is twice it in the
  bank) and averages about 4 wins a run against made-up sides. Against real entries, paired by strength, expect
  nearer the middle of the 3-defeats/7-wins range.
- **Coins:** a casual player earns about 12,000 a day in the first fortnight, 25,000 by month two and 42,000 late in
  the year, and builds 26 of the 28 stand levels in a year: income stays ahead of what there is to spend it on late in
  the year. The levers are stand prices, the Pro pack and transfer limits, and the All-Comers fee.
- **The ladder is still a clock.** Clubs reach the Grand League around day 70 to 78 and take a title about every 13
  days after it; the line-up is about 98 by day 90 and five 99s come between day 116 and day 184. Album power is
  uncapped, so rival ratings and pack odds only move the wall. Skills, cups and the All-Comers Cup are what there is
  to do once it is reached. Before launch, decide whether that is enough or whether album power needs a ceiling.

Pacing: 5 clubs a profile, 365 days, config version 8.

#### idle only (2 visits a day, never plays)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 10 (5/5: 9 to 10) |
| Reaches Stadium League 5 | day 28 (5/5: 28 to 30) |
| Reaches Grand League | day 78 (5/5: 76 to 81) |
| Reaches Grand League, title 1 | day 92 (5/5: 89 to 95) |
| Reaches Grand League, title 3 | day 119 (5/5: 118 to 125) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 93.4 / 96.7 / 98.2 / 98.6 / 99.0 |
| First 99 | day 46 (5/5: 29 to 51) |
| Three 99s | day 75 (5/5: 59 to 84) |
| All five 99s | day 184 (5/5: 158 to 200) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 9,798 / 16,630 / 19,523 / 23,189 / 33,195 |
| Packs opened a day | 10.1 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 8.6 / 14.6 / 22.0 |
| Level cups won in 365 days | 15.0 |
| All-Comers runs played, and wins a run | 0.0, NaN |
| Where the clubs are on day 90 | G, G, G, G, G+1 |
| Where the clubs are on day 180 | G+6, G+6, G+6, G+6, G+6 |
| Where the clubs are on day 365 | G+13, G+13, G+13, G+14, G+14 |

#### casual (3 visits, average skill)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 26 (5/5: 25 to 27) |
| Reaches Grand League | day 71 (5/5: 71 to 74) |
| Reaches Grand League, title 1 | day 83 (5/5: 82 to 86) |
| Reaches Grand League, title 3 | day 110 (5/5: 108 to 114) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 93.6 / 97.3 / 98.1 / 99.0 / 99.0 |
| First 99 | day 41 (5/5: 20 to 45) |
| Three 99s | day 65 (5/5: 56 to 91) |
| All five 99s | day 143 (5/5: 91 to 160) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 12,174 / 20,320 / 24,855 / 32,451 / 42,543 |
| Packs opened a day | 10.9 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 10.6 / 18.4 / 26.2 |
| Level cups won in 365 days | 16.0 |
| All-Comers runs played, and wins a run | 24.0, 4.0 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+14, G+15, G+15, G+15, G+15 |

#### casual who watches every ad

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 10) |
| Reaches Stadium League 5 | day 26 (5/5: 24 to 27) |
| Reaches Grand League | day 71 (5/5: 69 to 73) |
| Reaches Grand League, title 1 | day 83 (5/5: 81 to 85) |
| Reaches Grand League, title 3 | day 110 (5/5: 108 to 111) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.8 / 97.2 / 98.0 / 99.0 / 99.0 |
| First 99 | day 22 (5/5: 19 to 46) |
| Three 99s | day 58 (5/5: 32 to 83) |
| All five 99s | day 116 (5/5: 55 to 150) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 16,886 / 30,294 / 42,539 / 53,517 / 70,003 |
| Packs opened a day | 11.9 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 17.4 / 26.0 / 28.0 |
| Level cups won in 365 days | 15.4 |
| All-Comers runs played, and wins a run | 22.6, 3.7 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+15, G+15, G+15, G+15, G+15 |

#### engaged and skilled (6 visits)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 8 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 25 (5/5: 24 to 25) |
| Reaches Grand League | day 69 (5/5: 68 to 69) |
| Reaches Grand League, title 1 | day 80 (5/5: 79 to 81) |
| Reaches Grand League, title 3 | day 106 (5/5: 104 to 106) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 94.2 / 97.8 / 98.5 / 99.0 / 99.0 |
| First 99 | day 26 (5/5: 17 to 41) |
| Three 99s | day 50 (5/5: 38 to 76) |
| All five 99s | day 118 (5/5: 87 to 150) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 14,563 / 24,742 / 28,249 / 36,614 / 45,196 |
| Packs opened a day | 12.5 |
| Stand levels built on day 90 / 180 / 365 (of 28) | 12.0 / 19.8 / 27.2 |
| Level cups won in 365 days | 12.6 |
| All-Comers runs played, and wins a run | 23.4, 3.7 |
| Where the clubs are on day 90 | G+1, G+1, G+1, G+1, G+1 |
| Where the clubs are on day 180 | G+7, G+7, G+7, G+7, G+7 |
| Where the clubs are on day 365 | G+16, G+16, G+16, G+16, G+16 |

## M6: what the odds and the cap do

Casual player, five clubs, a year, against the M5 numbers:

| | Before (M5) | After (M6) |
| --- | --- | --- |
| Three 99s | day 45 (25 to 55) | day 72 (50 to 80) |
| All five 99s | day 120 (95 to 160) | day 178 (152 to 224) |
| Line-up average on day 30 / 60 / 90 | 96.2 / 98.5 / 98.6 | 94.4 / 97.2 / 98.4 |
| Reaches the Grand League | day 70 | day 72 |
| Where the clubs are on day 365 | G+16 for all | idle G+13, casual G+14 to 15, engaged G+15 to 16 |

Tried as well (casual player, same clubs):

| Odds back to the top row at | Rival cap | Three 99s | All five 99s | Day 365 |
| --- | --- | --- | --- | --- |
| tier 11 (Stadium League 1) | 105 | day 54 | day 172 | G+15 to 16 |
| tier 15 | 100 | day 72 | day 175 | G+16 |
| tier 15 | 105 | day 72 | day 179 | G+15 to 16 |
| tier 15 | 115 | day 72 | day 178 | G+15 |
| **tier 15** | **125** | **day 72** | **day 178** | **G+14 to 15** |

What this shows, and what is still open:

- **The odds do the slowing.** Ending the climb back at tier 15 rather than 11 puts the third 99 about 18 days later.
- **A cap at 100 or 105 does nothing.** A side of five 99s plays well above 99: chemistry (up to +9%), skills, and
  above all album teams, +1% each with no limit (+20% or so after a year). Rivals only stop a club once they catch
  that, so the cap has to be far above 99 to matter at all.
- **For the first six months the ladder is still a clock.** Every club is at G+6 or G+7 on day 180, whatever it
  does: promotion needs points, and points come one match every three hours. Only late in the year do clubs settle
  apart, and not by much. The levers, for a decision: a cap on album power (`album.bonusPerSet` × sets), a larger
  `rivalPrestigeStep` in the Grand League, or a promotion target there that grows faster (`prestigeGateStep`).
- **Coins earned barely move** (casual, months 2 to 12: about 25,000 to 32,000 a day).

## Baseline: today's numbers, before skills, odds and the rival cap

The report on the config as it stood after M3 (`pnpm pacing 365 5`). With the arcade played and Position packs bought
(all one position since M1), the squad tops out faster than the first estimate in [the long-game plan](../archive/2026-11-30-the-long-game.md): three 99s by about
day 25 to 42, and every club reaches each league within a few days of every other, whatever its squad.

Pacing: 5 clubs a profile, 365 days, config version 7.

### idle only (2 visits a day, never plays)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 10 (5/5: 9 to 10) |
| Reaches Stadium League 5 | day 28 (5/5: 27 to 29) |
| Reaches Grand League | day 76 (5/5: 74 to 77) |
| Reaches Grand League, title 1 | day 88 (5/5: 87 to 89) |
| Reaches Grand League, title 3 | day 116 (5/5: 114 to 116) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 96.0 / 98.5 / 98.6 / 98.9 / 99.0 |
| First 99 | day 25 (5/5: 14 to 36) |
| Three 99s | day 38 (5/5: 29 to 69) |
| All five 99s | day 159 (5/5: 57 to 173) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 9,727 / 15,377 / 19,797 / 23,749 / 26,342 |
| Packs opened a day | 9.1 |

### casual (3 visits, average skill)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 25 (5/5: 25 to 26) |
| Reaches Grand League | day 71 (5/5: 70 to 71) |
| Reaches Grand League, title 1 | day 82 (5/5: 81 to 82) |
| Reaches Grand League, title 3 | day 108 (5/5: 106 to 108) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 96.2 / 98.6 / 98.6 / 99.0 / 99.0 |
| First 99 | day 19 (5/5: 13 to 29) |
| Three 99s | day 42 (5/5: 25 to 53) |
| All five 99s | day 131 (5/5: 106 to 155) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 11,745 / 18,541 / 26,145 / 30,320 / 31,824 |
| Packs opened a day | 9.9 |

### casual who watches every ad

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 25 (5/5: 24 to 26) |
| Reaches Grand League | day 71 (5/5: 70 to 71) |
| Reaches Grand League, title 1 | day 82 (5/5: 81 to 82) |
| Reaches Grand League, title 3 | day 108 (5/5: 107 to 108) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 97.4 / 98.0 / 98.8 / 99.0 / 99.0 |
| First 99 | day 18 (5/5: 11 to 19) |
| Three 99s | day 25 (5/5: 20 to 56) |
| All five 99s | day 69 (5/5: 45 to 128) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 16,240 / 30,252 / 43,978 / 45,449 / 52,628 |
| Packs opened a day | 10.9 |

### engaged and skilled (6 visits)

| | |
| --- | --- |
| Reaches Floodlit League 3 | day 9 (5/5: 8 to 9) |
| Reaches Stadium League 5 | day 24 (5/5: 24 to 25) |
| Reaches Grand League | day 68 (5/5: 68 to 69) |
| Reaches Grand League, title 1 | day 80 (5/5: 79 to 80) |
| Reaches Grand League, title 3 | day 105 (5/5: 104 to 105) |
| Line-up average on day 30 / 60 / 90 / 180 / 365 | 97.0 / 98.4 / 98.4 / 99.0 / 99.0 |
| First 99 | day 20 (5/5: 11 to 21) |
| Three 99s | day 25 (5/5: 18 to 52) |
| All five 99s | day 102 (5/5: 45 to 134) |
| Coins earned a day, days 1–14 / 15–30 / 31–60 / 61–90 / 181–365 | 13,591 / 20,757 / 29,178 / 30,198 / 34,725 |
| Packs opened a day | 11.5 |

