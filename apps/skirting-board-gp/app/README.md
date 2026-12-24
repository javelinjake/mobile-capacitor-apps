# Skirting Board GP

A tapping game: toy cars race round the skirting boards of a house, and every tap on the race pays. Twelve rooms, each opened
by winning a race, then a tour of 36 houses that lasts about three years. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/skirting-board-gp/`.

## Run

```bash
pnpm --filter @ld/app-skirting-board-gp dev          # a phone-sized window, portrait
pnpm --filter @ld/app-skirting-board-gp test:unit
pnpm --filter @ld/app-skirting-board-gp test:e2e     # the full suite, on your machine
```

## Where things are

- Rules: `../core` (`@ld/skirting-board-gp-core`): taps, laps, turbo, upgrades, tracks, the tracks' shapes, races, medals,
  perks, moving house and the save format. Pure and deterministic. `pnpm --filter @ld/skirting-board-gp-core pacing` plays the opening with pretend
  players and prints when each thing happens; `season` plays the season that way and `tour` the three years after it, and `races` prints every plan for
  every race of the season. `../core/src/baseline` is the economy first supplied, for comparison only.
- `src/lib/game`: the one game session (clock, taps, purchases, saving) that the screen reads.
- `src/lib/game/race-run.ts`: one race as it is watched: the lights, the clock, the taps and the flag. The rules already
  know how it ends.
- `src/lib/career`: every word about rooms, races, choices, perks, houses and gadgets, and the advice after a race.
- `src/lib/race`: the three.js rooms (`rooms/`), track and cars, drawn from the session's snapshots. Nothing about the
  graphics may change while it races: see the note on `RaceStage`.
- `src/features/house`: the coins, the tap surface, what there is to buy, the return summary. `src/features/raceday`:
  the race sheet, the race panel and the result. `src/features/season`: every race, the jobs and gadgets, the
  player's car, moving day and the ending. `src/features/tour`: arriving in a house, and how each year went.
  `src/features/settings`.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: Settings has playtest tools (skip time, coins for the next track, skip
to the next room, win the house, a frame-rate readout). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in
it. See "Test APKs" in the repo's `AGENTS.md` for the playtest APK.
