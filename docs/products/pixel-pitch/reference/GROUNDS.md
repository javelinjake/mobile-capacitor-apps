# Pixel Pitch: a longer first session, club grounds, and news that is never lost

Summary: A longer first session, club grounds and news that is never lost: what was built.

What was built on branch `feat/pixel-pitch-grounds`, one commit per milestone, nothing pushed. The reasons are in
the plan: the first session was about 15 to 20 minutes of play stretched over an hour by the match timer, with no
promotion, cup or new system in reach; the stadium had no corners; the Welcome back popup could be lost; and coins
had too little to buy.

## Run it

```bash
pnpm --filter @ld/app-pixel-pitch dev                       # the app with the mock api, everything offline
pnpm --filter @ld/pixel-pitch-core pacing [days] [clubs]    # the opening run, then the long report
pnpm db:dev && pnpm --filter @ld/api-pixel-pitch test:integration
pnpm --filter @ld/app-pixel-pitch test:e2e
```

The playtest build's Settings has new tools: finish the build under way, end the opening run, restart the quests.

## What is built

- **M0, splits.** `league-names.ts`, `league-schedule.ts` and `club-league.ts` (`catchUpLeague`, shared by the sync
  and a kick-off) out of `league.ts` and `club.ts`; `regenMs` exported and used by the ads. No change of behaviour.
- **M1, stadium corners.** Each corner is drawn from the lower of its two stands (`cornerRows`), without aisles,
  windows or pylons; a tall stand no longer overhangs a small one.
- **M2, club news.** What a catch-up brought is kept on the club (`state.news`) until the app says it was seen
  (`/game/news/seen` with the `at` it showed, so news added meanwhile stays). The Home card "Club news" replaces the
  Welcome back popup, so a later answer can no longer lose it.
- **M3, kick off now.** In the opening run (Park League 3, until the first promotion or 20 matches) the player kicks
  off each league match, free. After it the gaps ramp (15, 30, 60, 120 minutes) to the 3-hour timer, and twice a day
  a match can be brought forward for 20 gems. The first promotion gate is 30 points (was 50). An unexpired live moment
  that a new match replaces is banked as a Big Chance.
- **M4, day one.** The Park Shield from the first sync; energy 6 (7 with the Pass); reward energy above the bar
  (`energy.extra`, spent first); a 28-step quest chain (`config-quests.ts`), the first six guiding a new player tab by
  tab; first stand levels at 500 / 1,000 / 2,000 / 3,500 coins. A club already past Park League 3 skips the chain.
- **M5, the build slot and the Physio Room.** Stands and buildings share one build slot. Levels 1 to 3 of a stand
  and level 1 of every building are built at once; later ones take 30 minutes to 12 hours and finish on the server's
  clock in the sync after their time, with a line in the club news. The Physio Room adds arcade energy and brings it
  back sooner. The stadium page shows the grounds as a strip of plots drawn by level, the build under way, and each
  building's card.
- **M6, the Training Ground and the Manager's Office.** Training sessions at a discount, +1 trained when collected
  (an action: a catch-up never writes cards). The office assistant warms the side up for every league match, read at
  each kick-off; the player's own warm-up wins when bigger, and the odds use the same rule.
- **M7, the Youth Academy.** An intake of three young players (Grassroots to Pro by level) every 12 to 24 hours, one
  signed free on a screen that reuses the Star Signing layout (`SigningChoices`). At levels 4 and 5 one of the three
  may be a copy of a player the club has, up to Pro, then Star.
- **M8, tuning and this handover.** The pacing simulation builds, trains and signs from the academy
  (`scripts/pacing-grounds.ts`), and the report has a row for each building. Config version 9.

**Not built: the coach.** The plan's coach (a per-club boost to the formation edges) would change the match maths
that the odds, the line-up suggestions and every result share. It was the first thing to cut, and it is cut: the
grounds are complete without it, and it can be designed on its own if wanted.

## The buildings

| Building | Opens | Levels | What it does (level 1 → top) |
| --- | --- | --- | --- |
| Physio Room | Park League 3 | 5 | +1 → +3 arcade energy; a point back every 90 → 60 minutes |
| Training Ground | Park League 2 | 5 | 1 → 3 players at a time; 60 → 30 minute sessions; 25% → 50% off |
| Manager's Office | Park League 1 | 4 | the assistant's warm-up, +2% → +5% attack (never above a decent kick) |
| Youth Academy | Floodlit League 3 | 5 | an intake every 24 → 12 hours; Grassroots and Semi-Pro → Pro; copies at 4 and 5 |

Every cost, time and effect is a PLACEHOLDER in `config-grounds.ts`, as are the stand build times
(`stadium.stands[].buildMinutes`).

## Pacing

From `pnpm --filter @ld/pixel-pitch-core pacing 120 3` (three clubs a profile: read the days as rough).

The opening run (40 clubs a profile, a run of 20, gate 30): 39 or 40 of 40 promote inside it in every profile, after
12 or 13 matches, which is 20 minutes of play for a player who skips the matches, 36 for an average one and 55 for one
who watches every match. Before this work the first session had no promotion at all.

| Building | First built (median day) | Level on day 30 / 90 |
| --- | --- | --- |
| Physio Room | 0 to 1 | 2 / 3 (4 for the ad watcher) |
| Training Ground | 3 to 8 | 1 to 2 / 2 to 3 |
| Manager's Office | 6 to 19 | 1 / 2 to 3 |
| Youth Academy | 7 to 10 | 1 to 2 / 2 to 3 |

The simulated players build only with twice the price in the bank and after the stands, so a real player who wants a
building can have it sooner. Nothing reaches its top level by day 90, which leaves the grounds as a long goal; if
playtesters find that too slow, lower the costs of levels 3 to 5 first. Crews still open at Park League 1, as
before.

## Release notes

- **The live `game-config` global must be saved again.** A global saved before this work has no `grounds` and no
  `quests`: the schema fills them with empty lists, so live clubs would see no buildings and no quest chain. Paste
  the new defaults in (or clear the field to use the built-in defaults) and save; the save bumps the version.
- **The app's cached config.** The app keeps the config it last read in its offline cache and reads it again after
  10 minutes, or as soon as an answer says it was made with a newer version. After the global is saved, clubs pick
  up the buildings within minutes; nothing breaks meanwhile (a building the app does not know is just not shown).
- **Old saves need no migration.** New club fields (`news`, `quests`, `counts`, `grounds`, `energy.extra`) come from
  `newClubState` through `upgradeState`.

## Known

- The e2e Crew Clash test (`crews.spec.ts:80`) fails on every project; it failed the same way before this work.
- The core lineup timing test (under 50 ms) can fail when the machine is busy.
