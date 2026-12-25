# Two Point Two

A whole pit stop with three fingers, in about two seconds. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/two-point-two/`.

## Run

```bash
pnpm --filter @ld/app-two-point-two dev          # open it on a phone on the same Wi-Fi to use three fingers
pnpm --filter @ld/app-two-point-two test:unit
pnpm --filter @ld/app-two-point-two test:e2e     # the full suite, on your machine
pnpm --filter @ld/two-point-two-core test:unit   # the rules, against the spec's own numbers
```

On a keyboard: hold A for the pad on the left and L for the one on the right, and press the space bar for the tyre. With “One finger at a time” on, each is a press to hold and a press to let go.

## Where things are

- Rules, times, the daily stop, the tables and the save: `../core` (`@ld/two-point-two-core`). `play(stop, touch)` is the whole game, `look(stop, now)` is what there is to see at a moment, and every number is in `rules/numbers.ts`. Pure, with no clock and no React.
- `src/features/play`: the stop on a screen. `fingers.ts` follows each finger by its id and turns it into touches of the jack, the gun and the tyre. `run.ts` puts the page’s clock to the rules. `drawing.ts` moves the picture every frame, `shown.ts` decides the words and `noises.ts` the sounds. `use-pit-stop.ts` joins them to the page.
- `src/features/{home,how,result,table,times,more,settings}`: the other screens. None of them knows about another: addresses are in `src/lib/places.ts`, and `src/pages` is where a stop meets its result.
- `src/lib/results.ts` and `src/lib/mates.ts`: a daily result as a link or a code, and what to do with one that arrives.
- `src/lib/sounds`: every sound, made in code. `src/lib/services`: the shop, the adverts and the counts. `src/lib/clock.ts`: the only place that asks the phone what time it is.

## Where a time comes from

From the touch, never from the screen. `touchTime` in `src/lib/clock.ts` reads the moment stamped on the event, and moves saved up between two frames are read one by one, each with its own. Frames only look. So never store what a frame worked out: `run.ts` keeps the stop as it was after the last touch, and only a touch changes it. `tests/unit/run.spec.ts` holds the same stop to the same thousandth on screens drawing 11, 60 and 120 times a second.

## The daily table has no server

A result is a date, a way of playing, a time and a first name, in a link or a code. The table on a phone holds whoever has sent theirs, once each. Nothing proves a time was really done, only that the machine could have done it. While `hostname` in `app.meta.ts` is empty a store build has no link to give, and sends a code to paste instead.

A day’s stop is made from its date and `DAILY_VERSION`. Changing how stops are made means a new version, and keeping the old way for the days before: see `core/src/rules/go.ts`.

## Money

- **One purchase**, an entitlement called `clear_pit_lane`: no adverts, four more cars, and every daily stop that was missed. The price on the button is the store’s. A live build with no RevenueCat key does not offer it (`.env.example`).
- **Adverts**: between practice goes only, at most one every three minutes. Never during a stop, never in the first session, never on the daily, and never once they have paid. The rule is `isAdDue` in the core; the game only calls `maybeShowAd('between-practice')`. Google’s consent question comes before Apple’s about tracking, on the home screen.
- **A release with no adverts**: turn `capabilities.ads` off in `app.meta.ts`, take `@capacitor-community/admob` out of `package.json`, and run `native:configure`. With the ad units missing none are shown, but the plugin would still be in the app and the stores would still ask about it.
- Before a release with adverts, put the AdMob app ids in `admob` in `app.meta.ts` and the ad units in the environment. Until then Google’s test ids are used.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, no adverts, and playtest tools in Settings (skip a day, have today’s go again, give the purchase back, start again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
