# Version one: thirty fields, a weekly trial and six dogs

Status: built
Size: large
Summary: The whole game in the spec, playable from ten sheep in the Home Field to 300 in the Big Gather: thirty fields, a flock that carries over, the neighbour, the kennel, the weekly trial with a table for mates, sound, the comfort settings and four purchases.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas
(“That’ll Do”, thirteen boards and five playable fields).

## What is in it

- **The flock**, in `core`: the canvas’s tested code, ported line for line first and checked against it sheep by sheep.
- **Thirty fields** in three groups, each played by two robot dogs ten times.
- **Every board on the canvas**, small phones and iPads, the icon and logo from code, and the iOS and Android projects.
- **Your flock**: stars, lambs, strays, and the neighbour who brings them back.
- **The weekly trial**, with a small server for tables of mates. It plays with no signal and sends the times later.
- **Sound**, made in code: baas from where the sheep are, feet, the gate, an owl at dusk.
- **Comfort**: no dusk, run to my finger, outlines, the fear ring, less movement, arrow keys and a controller.
- **Money**: one kind of advert, No ads, and three coats. Seven anonymous counts, off until allowed.

## The robot dog’s times, to compare with the spec

One lot of sheep in an open field, the middle of ten goes, in seconds. `pnpm --filter @ld/thatll-do-core robot sizes`
prints it, and `robot` alone prints all thirty fields.

| Sheep | Quick dog | The spec’s | Slow dog | The spec’s |
| --- | --- | --- | --- | --- |
| 10 | 4 | 5 | 5 | 6 |
| 30 | 7 | 18 | 7 | 26 |
| 60 | 9 | 17 | 11 | 24 |
| 100 | 12 | 28 | 12 | 32 |
| 172 | 20 | 45 | 28 | 55 |
| 200 | 22 | 53 | 35 | 72 |
| 230 | 22 | 54 | 37 | 52 |
| 300 | 31 | 79 | 39 | 66 |

No sheep was lost in these, or in the 600 goes at the thirty fields. **This dog is about twice as quick as the spec’s, so
step 3’s “give or take a fifth” is not met.** The flock is the same one, so the difference is the dog: it was written from
the spec’s two sentences about it, plans a way round the walls, and wastes less running. A player’s time is worked out
from it (three times the slow dog’s middle, or more), so where the spec gives no time of its own the clock may be tight.
Watch three people play before trusting it.

## The build order was not followed

The spec says to build one field with 300 sheep, try it on a cheap Android phone, and only then go on. Its own first
prompt asks for that step alone. Everything up to the shop is written instead. **None of the finish lines that need
people or a phone has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. The flock | 60 frames a second on a real cheap Android, and eight of ten people smile |
| 2. Five fields | Somebody goes back for a stray they did not need |
| 3. The robot dog | It finds the spec’s times, give or take a fifth (above) |
| 4. Thirty fields | A new player reaches field 10 with no help |
| 5. Sound | People play with it on |
| 6. The trial | A group plays two weeks running |
| 7. Money | A real advert, a test purchase and a restore on an iPhone and an Android phone |
| 8. Comfort | Somebody finishes the lowlands with no clock |
| 9. Closed test | 14 days with testers and no crash left open |

The order still matters. Put field 30 on a cheap phone first: a playtest build has “Go to field 30” in Settings.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| `src/flock` in the app, and new `packages/ads`, `packages/daily` and `packages/game-kit` | Rules in `core`; adverts, buying and saving in `@ld/native` and `@ld/offline` | It is how every game here is set up. Buying several things once each was missing, so `@ld/native/shop` is new |
| A shepherd says “That’ll do”, recorded properly | A two-note whistle made in code | It needs a person and a microphone. `app/src/lib/sounds/calls.ts` is where it goes |
| A suspicious time is checked by playing the steering back | Not checked. See [how it works](../reference/how-it-works.md) | Nothing is won but a coat. It can be added without changing the game |
| Keep your distance shows the first time they scatter | After the first field’s first real charge: six at once, fewer in a small flock | One sheep strays inside 40 on most goes, and the card would mean nothing |
| The how-to card is in the middle, over the dog | Moved to one side | You could not see the dog it was about |
| No dusk takes the clock away | Not in the weekly trial | The time is the score |
| Three stars bring lambs | The first time at each field. After that, only while the flock is smaller than if it had never lost one | Otherwise one easy field played over and over makes 300, or a careless Lowland shuts the Fell for good |
| “8 quicker than last time” | “8 quicker than your best” | Only the best is kept |
| Settings’ rows | Also Vibration, Less movement, No ads, Take me off the trial table, and About | Every app here has the first two; the stores and the law want the others |
| No way to Settings on Home’s board | A small round button | There was no other way in |

## Decisions still open

| Question | What it does today |
| --- | --- |
| Is losing sheep for good too harsh? | The spec’s rule: gone, unless the neighbour goes. Try it with children |
| Drag to steer, or run to the finger, to start with? | Drag |
| Is 300 enough of a crowd, or a second dog and 1,000? | 300 |
| £1.99 for a coat, or all six as rewards? | Three to buy, two to earn, one from the start |
| Is the name free? Nobody has checked trademarks | That’ll Do. The app id is `uk.co.lewisdigital.thatlldo` and cannot change once it is in a store |

## Before it can go in a store

- A web address and a server for the trial (`pnpm provision:api`), and the addresses in `app.meta.ts`. Without them the
  game works and tables do not.
- A RevenueCat project with four entitlements, `no_ads`, `mist`, `biscuit` and `mop`, and the products in both stores.
- An AdMob account, the app ids in `app.meta.ts`, a rewarded unit for each phone, and its privacy message.
- PostHog and Sentry keys, if the counts and crash reports are wanted.
- Privacy, terms and support pages, and the Apple team id in `app.meta.ts`.
- [The store page](../reference/store-page.md), its pictures, and `store-notes/<version>.md`.

## Not tested

It has been played in Chromium only, at phone and iPad sizes. It has not run on a phone, in Safari, with a screen reader,
or with a real advert or purchase. The Android project compiles; the iOS one has not been tried. Nobody has listened to the sounds: they
were checked by their numbers.
