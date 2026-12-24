# Half-Time

Run a small country’s electricity for two minutes at a time, and survive the moment everybody puts the kettle on. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/half-time/`.

## Run

```bash
pnpm --filter @ld/app-half-time dev              # a phone-sized window, or a wide one for the iPad layout
pnpm --filter @ld/app-half-time test:unit
pnpm --filter @ld/app-half-time test:e2e         # the full suite, on your machine
pnpm --filter @ld/half-time-core simulate        # how six simulated players get on with each day
pnpm --filter @ld/half-time-core check:daily     # makes and checks a year of daily grids
```

On a keyboard: left and right for gas, space for hydro, up and down for imports, P to pause.

## Changing how it feels

Every number that affects balance is in `../core/src/grid/numbers.ts`, and each day’s own targets are in its file in `../core/src/days`. Change one, run `simulate`, and read the table. A day ships only if it passes the four balance rules in `../core/src/players/simulate.ts`; the tests run a shorter version of the same thing.

## Where things are

- Rules, days and words: `../core` (`@ld/half-time-core`). `grid` is one step of the simulation, `days` the twelve, `daily` the maker and its checker, `report` the lights and the sentence, `save` what is kept. Pure, with no React.
- `src/features/play`: playing. `play-loop.ts` turns frames into tenths of a second and draws in between; `use-play.ts` ties it to the save, the sounds and the app being left. The dial, gas, hydro and imports are a file each.
- `src/components/map`: the island and its towns. `src/components/charts`: the forecast and the frequency line.
- `src/features/{home,briefing,report,today,unlock,settings}`: the other screens. None of them knows about another: addresses are in `src/lib/places.ts`.
- `src/lib/sounds`: every sound, made in code. `levels.ts` says how high the hum is for a frequency.
- `src/lib/save`: the one save. `src/lib/services`: the shop, the counts and speaking. `src/lib/clock.ts`: the only place that asks the phone what day it is.

## The purchase

One purchase, an entitlement called `every_day`: all twelve days, and every daily grid that was missed. The price on the button is the store’s. A live build with no RevenueCat key does not offer it (`.env.example`).

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, and playtest tools in Settings (skip a day, open every day, start again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
