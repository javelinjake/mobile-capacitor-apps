# That’ll Do

You’re the sheepdog. Steer with one thumb, keep the flock together, and watch ten sheep grow to 300. The game is saved on the device; there is no sign-in. The api (`../api`) holds the weekly trial’s tables. Product documents are in `docs/products/thatll-do/`.

## Run

```bash
pnpm --filter @ld/app-thatll-do dev              # nothing else to run: pretend mates, a pretend shop
pnpm --filter @ld/app-thatll-do test:unit
pnpm --filter @ld/app-thatll-do test:e2e         # the full suite, on your machine
pnpm --filter @ld/thatll-do-core robot           # two robot dogs play every field ten times
```

On a keyboard: the arrows or W, A, S and D to run, Escape or P to pause. A controller’s stick or arrows work too.

With the real table: `pnpm db:dev`, then `pnpm --filter @ld/api-thatll-do dev`, then `VITE_DATA_MODE=live pnpm --filter @ld/app-thatll-do dev`.

## Changing how it feels

Every number the flock and the dog move by is in `../core/src/flock/numbers.ts`. Each field is a few lines of data in `../core/src/fields`. Change one, run `robot`, and read the table: a field ships only if both dogs get every sheep home in all ten goes, in half the time a player has.

## Where things are

- Rules, fields and the robot: `../core` (`@ld/thatll-do-core`). `flock` is one step of the simulation, `fields` the thirty, `robot` the dogs that check them, `play` steering and stars, `save` what is kept, `trial` the week’s field and its table. Pure, with no React.
- `src/components/field`: drawing. The ground once, each kind of sheep once in 24 directions, then stamps.
- `src/components/play`: one go at a field, used by the fields and by the trial. `play-loop.ts` turns frames into sixtieths; `use-play.ts` joins it to the drawing, the steering, the sounds and the app being put down.
- `src/features/{home,fields,kennel,shop,trial,settings}`: the screens. None of them knows about another: addresses are in `src/lib/places.ts`.
- `src/lib/save`: the one save. `src/lib/sounds`: every sound, made in code. `src/lib/services`: the shop, the adverts and the counts. `src/lib/clock.ts`: the only place that asks what day it is.
- `src/lib/trial`: who this phone is on the server, the goes waiting to be sent, and the table. It loads only with the trial’s screens.

## Money

Four purchases, each an entitlement and a package in RevenueCat’s current offering, called by the same id: `no_ads`, `mist`, `biscuit`, `mop`. The prices on the buttons are the store’s. A live build with no RevenueCat key offers nothing for sale, and one with no AdMob unit never mentions adverts: the neighbour goes for nothing.

## Builds

`VITE_DATA_MODE=mock` is the playtest build, with playtest tools in Settings (go to field 30, skip a week, forget everything). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
