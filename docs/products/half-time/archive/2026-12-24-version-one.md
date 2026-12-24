# Version one: twelve days and today’s grid

Status: built
Size: large
Summary: The whole game in the spec, playable from an ordinary Tuesday to New Year’s Eve: twelve days, a new grid every day, the hum, the report, the share picture, the comfort settings, the iPad layout and the one purchase.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas
(“Half-Time”, twelve screens and a playable cup final).

## What is in it

- **The grid**, in `core`: one plain function that moves the country on a tenth of a second. Every number is in
  `grid/numbers.ts`. All eleven tests the spec lists are there, plus the days, the report and the save.
- **Twelve days**, each through the simulator: 1,000 evenings for each of six players.
- **Today’s grid**: made from the date and checked by the simulated players before it is let out. 365 days from
  24 December 2026 pass, with 1.2 tries on average and 3 at most.
- **The report**: three lights, the frequency line, and one sentence about the decision that mattered most.
- **Every screen on the canvas**, the iPad layout, the icon and logo from code, and the iOS and Android projects.
- **Sound**, made in code: the hum that follows the frequency, the crowd, one kettle and then hundreds.
- **Comfort**: slower days, tap for hydro, colour-safe colours, spoken frequency, less movement, and a keyboard.
- **The purchase**, sharing, and seven anonymous counts that are off until allowed.

## The simulator’s table, to compare with the spec

Cup final, 1,000 evenings each. The spec’s number is in brackets. `pnpm --filter @ld/half-time-core simulate cup-final`
prints it.

| Player | Nobody in the dark | Blackouts | Steady | Cost | All three |
| --- | --- | --- | --- | --- | --- |
| Never touches it | 0% (0%) | 7.7 (7.6) | 19% (19%) | £0.87m (£0.87m) | 0% |
| Only reacts | 42% (40%) | 0.7 (1.1) | 59% (58%) | £1.02m (£1.02m) | 1% |
| Starts 4 seconds early | 100% (100%) | 0 (0) | 78% (75%) | £1.02m (£1.02m) | 99% |
| 8 seconds early | 100% (100%) | 0 (0) | 69% (70%) | £1.03m (£1.05m) | 44% |
| 12 seconds early | 100% (100%) | 0 (0) | 65% (66%) | £1.06m (£1.07m) | 1% |
| 24 seconds early | 100% (100%) | 0 (0) | 39% (44%) | £1.14m (£1.17m) | 0% |

The players are written from the spec’s description of them, so the last few points of difference are in how they play
rather than in the grid. All twelve days pass the four balance rules.

## The build order was not followed

The spec says to build Cup final, watch ten people play it, and only then go on. Everything up to the shop is written.
**None of the finish lines that need people has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. Cup final | 8 of 10 people who black out press Again without being asked |
| 2. The hum | Somebody playing with their eyes shut can tell when it is going wrong |
| 3. Three days | A new player reaches Cup final with no help |
| 6. Comfort | Somebody colour-blind plays Cup final and never asks what a colour means |
| 7. The shop | A test purchase and a restore on an iPhone and an Android phone |
| 8. Closed test | 14 days with testers and no crash left open |

The order still matters. If people do not press Again, change `grid/numbers.ts` before anything else here is polished.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| Rules in the app’s `src/grid`, a new `packages/game-kit` | Rules in `core`, and the repo’s own packages | It is how every game here is set up. The saved game, the one purchase and speaking aloud were missing, so they are now in `@ld/offline` and `@ld/native` for the next game too |
| Capacitor 9 | Capacitor 8 | It is what the repo is on. Moving is a job for every app at once |
| Hydro “stops when the reservoir’s empty” and “refills when you let go” | It stops at once, and refills only once the button is let go | Otherwise holding an empty reservoir gives a trickle for ever |
| Leaving a day | Leaving one of the twelve ends it. Leaving today’s grid keeps it, to finish that day | One go should not be lost to a phone call |
| Again in the pause menu | Not on today’s grid | One go |
| Home’s daily card shows a firework | It shows that day’s own picture | Every day has one |
| Tick boxes in Settings | The repo’s switches, a Vibration switch and an About group | Every app here has them |
| An upright iPad | The phone layout, larger. On its side it is the canvas’s | The canvas shows it only on its side |
| Asks after Cup final | Once. After that only from a locked day, a missed grid, or Settings | Asking every time would be the full-screen ad the spec did not want |

## Decisions still open

| Question | What it does today |
| --- | --- |
| Does Half-Time stay as the name? Nobody has checked trademarks | Half-Time. The app id is `uk.co.lewisdigital.halftime` and cannot change once it is in a store |
| Phones first and Steam later, or both? | Phones first. The keyboard and the wide layout Steam needs are in |
| Should today’s grid allow one go or three? | One |
| Should carbon earn a light? | No. It is a number to beat, next to your best |

## Before it can go in a store

- A RevenueCat project with an entitlement called `every_day`, and the £4.99 product in both stores.
- PostHog and Sentry keys, if the counts and crash reports are wanted.
- Privacy, terms and support pages, a web address, and the Apple team id in `app.meta.ts`.
- [The store page](../reference/store-page.md), its pictures, and `store-notes/<version>.md`.

## Not tested

It has been played in Chromium only, at phone and iPad sizes. It has not run on a phone, in Safari, with a screen reader
or with a real purchase, and nobody has listened to the sounds: they were checked by their numbers.
