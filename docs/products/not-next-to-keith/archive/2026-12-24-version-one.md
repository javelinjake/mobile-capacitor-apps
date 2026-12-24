# Version one: a wedding a day

Status: built
Size: large
Summary: The whole game in the spec, playable from the first wedding to the archive: a year of dailies, 60 archive weddings, hints, the family album, the share picture, the one purchase and the ads.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner's design canvas
("Not Next to Keith", fourteen screens).

## What is in it

- Every rule in the spec, in `core`: seating, swapping, the seven kinds of clue, pencil marks, undo, the streak, the free
  hint, what the purchase opens and the save.
- The maker: it lays a table, picks clues, solves, grades by rounds of reasoning, writes the hints and lays the
  weddings out over the year. `check:weddings` refuses a bad file ([how](../reference/weddings.md)).
- 435 weddings: the first two, 60 for the archive, and every day from 24 December 2026 to 31 December 2027.
- Every screen on the canvas, the icon and logo from code, and the iOS and Android projects.

## The build order was not followed

The spec says to build ten weddings, watch twenty people play them, and only then go on. The owner asked for the game to
be built, so steps 1 to 7 are written. **None of the finish lines that need people has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. Ten weddings | 12 of 20 people finish at least five, and some ask for more |
| 2. The maker | Read a month aloud (`read-aloud`) and swap out anything boring |
| 3. The daily | Play it every morning for a week |
| 4. Teaching | Three people who have never played finish day one with no help |
| 5. The family | Somebody talks about Keith as if they know him |
| 6. The shop | A test purchase and a restore on an iPhone and an Android phone |
| 7. Ads | Say no to consent on a phone, with real ad units, and still have a working game |

The order still matters: if people do not finish ten, change the puzzles before anything else here is polished.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| A new `packages/game-kit` | The packages the repo already has (`@ld/game`, `@ld/native`, `@ld/offline`, `@ld/telemetry`) | They do the same jobs and are tested |
| Capacitor 9 | Capacitor 8 | It is what the repo is on. Moving is a job for every app at once |
| Dailies for 2027 only | From 24 December 2026 | So there is a wedding on the day it was built, and it is the one worked through in the spec |
| One table kept in the save | Every unfinished table | Opening an archive wedding would have thrown away today's |
| Tick boxes in Settings | The repo's switches, a Vibration switch and an About group | Every app here has them |
| Remove ads on its own page | Also a button in Settings, until it is bought | Somebody looking for it looks there |
| An ad after a wedding | Never after the seventh, where the purchase is offered instead | Two interruptions in a row |
| Hint buttons name an ad | Hints are free where there is no ad to show, or the ad fails to load | Nobody should be stuck because an ad did not arrive |
| A kitchen and a door | Never both at one table | The two pictures are too alike at that size |
| Some clue wordings over 38 characters | Reworded | The spec's own limit |

## Decisions still open

| Question | What it does today |
| --- | --- |
| Is the name safe? Nobody has checked trademarks | Not Next to Keith. The app id is `uk.co.lewisdigital.notnexttokeith` and cannot change once it is in a store |
| Ads at launch, or purchase only? | Both are written. With no ad units there are no ads, no consent screen and hints are free. Launching that way is one switch: see the app's README |
| Clashes straight away, or when the table is full? | Straight away. "Show clashes straight away" in Settings does the other, with a "Check the table" button |

## Before it can go in a store

- A RevenueCat project with an entitlement called `no_ads`, and the £3.99 product in both stores.
- AdMob app ids and four ad units, if there are to be ads, and both stores' privacy forms.
- PostHog and Sentry keys, if the counts and crash reports are wanted. Both are off until the player allows them.
- Privacy, terms and support pages, a web address, and the Apple team id in `app.meta.ts`.
- Store pictures, and `store-notes/<version>.md`.

## Not tested

It has been played in Chromium at phone sizes only. It has not run on a phone, in Safari, with a screen reader, or with a
real purchase, ad or notification.
