# Not Next to Keith

A daily seating plan puzzle. One wedding a day, and one arrangement of the table that nobody sulks about. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/not-next-to-keith/`.

## Run

```bash
pnpm --filter @ld/app-not-next-to-keith dev          # a phone-sized window, portrait
pnpm --filter @ld/app-not-next-to-keith test:unit
pnpm --filter @ld/app-not-next-to-keith test:e2e     # the full suite, on your machine
```

## Where things are

- Rules, weddings and the family: `../core` (`@ld/not-next-to-keith-core`). `rules` is the game, `family` is every word
  anybody says, `maker` makes and checks weddings, and `weddings` is the files it made. Pure, with no React.
- `src/components/table`: the round table as a picture. `geometry.ts` says where every chair goes, on a board 390 wide.
  `src/components/faces`: one drawing for each relative. The share picture and the app icon use the same ones.
- `src/features/table`: playing. `table-state.ts` is what a tap or a drop does, `use-drag.ts` turns a finger into one of
  those, and `use-table.ts` saves each move.
- `src/features/{home,solved,archive,family,unlock,settings}`: the other screens. None of them knows about another:
  addresses are in `src/lib/places.ts`.
- `src/lib/save`: the one save. `src/lib/services`: the shop, ads, reminder and counts. `src/lib/sounds`: every sound, made
  in code. `src/lib/clock.ts`: the only place that asks the phone what day it is.

## The purchase and the ads

One purchase, an entitlement called `no_ads`: no ads, free hints, and the whole archive. The price on the button is the
store's. A build with no RevenueCat key does not offer it, and one with no ad units shows no ads and gives hints free
(`.env.example`).

A production store build stops if ads are on and the AdMob ids are missing. To launch with no ads at all, turn `ads` off in
`capabilities` in `app.meta.ts`, take `@capacitor-community/admob` out of `package.json`, then run `pnpm install` and
`APP_ENV=dev pnpm native:configure`. The game needs no other change.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, a pretend ad, and playtest tools in Settings (skip a day,
finish weddings, start again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See "Test
APKs" in the repo's `AGENTS.md` for the playtest APK.
