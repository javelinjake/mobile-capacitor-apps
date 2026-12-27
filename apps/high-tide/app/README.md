# High Tide

Ten scoops of sand and one tide. Shape the beach, let the sea in, and see whether the castle’s still there. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/high-tide/`.

## Run

```bash
pnpm --filter @ld/app-high-tide dev              # a phone-sized window, or a wide one for an iPad
pnpm --filter @ld/app-high-tide test:unit
pnpm --filter @ld/app-high-tide test:e2e         # the full suite, on your machine
pnpm --filter @ld/high-tide-core test:unit       # the water, and all eighty beaches against their solutions
```

On a keyboard: arrows move a spade, and Shift moves it further. Space starts a scoop and ends it. P piles, D digs, U undoes, T lets the tide in, Escape pauses.

## Where things are

- Water, sand, beaches, stars and the save: `../core` (`@ld/high-tide-core`). `tide` is one step of the sea, `beaches` the eighty, `daily` the hundred daily ones, `solve` the solver, `play` what happened and why, `save` what is kept. Pure, with no React. How to make or change a beach is in `docs/products/high-tide/reference/making-beaches.md`.
- `src/lib/tide/session.ts`: one beach being dug and flooded, outside React. It turns frames into sixtieths of a second, so every phone gets the same tide.
- `src/lib/drawing`: the picture. `painter.ts` picks one of two: `real`, drawn by the graphics chip and fetched after the first screen, or `flat`, for a phone or browser that cannot. `shown-water.ts` works out what water either of them shows. It only looks: nothing in it can change how the water goes.
- `src/lib/castle`: what the castle looks like, from the beach and how many goes there have been at it.
- To see the lifelike picture on a computer with no graphics chip, run `__highTidePlaytest.drawRealSlowly()` in the console of a mock build. It says `real` or `flat`.
- `src/features/play`: digging, by finger, by taps or from a keyboard, and the panel under the beach.
- `src/features/{home,beaches,today,clip,more,settings}`: the other screens. None of them knows about another: addresses are in `src/lib/places.ts`.
- `src/lib/clip`: the six second clip, recorded from the scoops. `src/lib/results.ts` and `src/lib/mates.ts`: a daily result as a link or a code, and checking one that arrives.
- `src/lib/sounds`: every sound, made in code. `src/lib/services`: the shop, the adverts, the counts and the reminder. `src/lib/clock.ts`: the only place that asks the phone what day it is.

## The daily table has no server

A result is a date, a first name and the scoops, in a link or a code. The phone that gets one plays the tide again for itself, so what the table says is what really happened, and a result cannot claim something its scoops do not do. The table on a phone holds whoever has sent theirs. While `hostname` in `app.meta.ts` is empty a store build has no link to give, and sends a code to paste instead.

## Money

- **One purchase**, an entitlement called `forty_more`: forty more beaches, every past daily beach, and no adverts. The price on the button is the store’s. A live build with no RevenueCat key does not offer it (`.env.example`).
- **Adverts**: one short one after every fourth beach beaten, from the eleventh on. Never after a loss, between tries or on the daily beach, and never once they have paid. The rule is `isAdDue` in the core; the game only calls `maybeShowAd('after-beach')`. Google’s consent question comes before Apple’s about tracking, on the home screen, and only once somebody is past the first ten beaches.
- **A release with no adverts**: turn `capabilities.ads` off in `app.meta.ts`, take `@capacitor-community/admob` out of `package.json`, and run `native:configure`. With the ad units missing none are shown, but the plugin would still be in the app and the stores would still ask about it.
- Before a release with adverts, put the AdMob app ids in `admob` in `app.meta.ts` and the ad units in the environment. Until then Google’s test ids are used.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, no adverts, and playtest tools in Settings (skip a day, open every beach, start again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
