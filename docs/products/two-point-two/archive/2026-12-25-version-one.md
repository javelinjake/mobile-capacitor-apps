# Version one: the stop, the daily and the four silly cars

Status: built
Size: large
Summary: The whole game in the spec: the five jobs timed from each touch, practice, the daily stop and its table, your times, the comfort settings, adverts and the one purchase.

Built on 24 and 25 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas
(“Two Point Two”, ten boards).

## What is in it

- **The stop**, in `core`: `play(stop, touch)`, with no clock inside. Every time is the touch’s own, so a slow screen and
  a fast one give the same answer, and the five parts always add up to the total.
- **Three fingers**: each followed by its own number, on two pads and the whole of the wheel. A thumb that slides off a
  pad has let go of it.
- **Practice**, a slow first go that waits for every step, and practising the drop by itself.
- **The daily stop**: made from its date, so it is the same on every phone with nothing to download. It counts as the go
  from the moment the car comes into sight, even if the game is closed.
- **The mates’ table**, with no server: a time goes in a link, or a code to paste.
- **Your times**: the last fifteen goes, best, usual, wheels lost, and the best of each job added up.
- **Five cars**, all drawn in code: number 22, and a van, a tractor, a tuk-tuk and a hearse with the purchase.
- **Comfort**: one finger at a time with its own table, big targets, left-handed, clicks, sound, less movement, a
  keyboard (A and L for the pads, space for the tyre).
- **Sound**, made in code: the jack, the gun with a click that rises as the nut goes on, the car leaving, one cheer.
- **Money**: adverts between practice goes only, the £1.99 purchase, a restore, and five anonymous counts.

## The build order was not followed

The spec says to build the finger work first, try it on a real phone, and only then go on. Everything up to the shop is
written. **None of the finish lines that need people has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. Just the finger work | Times drop a lot in ten minutes, and people keep going |
| 2. The feel | Someone can do it with their eyes shut, nearly |
| 4. The daily | A week with six friends |
| Closed test | 14 days with testers and no crash left open. A personal Google account needs at least 12 of them |

Step 1 decides whether this is a game. If times do not drop, the numbers to change are all in
`apps/two-point-two/core/src/rules/numbers.ts`. Changing them after people have played a daily stop needs a new
`DAILY_VERSION`, which is explained beside it.

## Rules the spec leaves open

| Question | What it does |
| --- | --- |
| A pad pressed before the car stops | Nothing lifts until half a second after it stops, so the penalty is part of “Jack up” and the five parts still add up |
| The gun held before the jack is up | It starts to bite when the car is up. Nothing is lost by being early |
| A nut let go of half way | It keeps what it had. Hold it again for the rest |
| Swiping with the gun still on | The tyre goes when the gun comes off |
| Swiping before the nut is loose | It does not move, and has to be swiped again. What that costs is the time it took |
| Holding the gun past green | The car cannot come down until the gun is off, so it costs exactly that time |
| Letting go of the jack before touching the old nut | The car comes down and can be lifted again. After that, and before green, the wheel is lost |
| “Would have been” | The green for that go, and the car coming down straight after it |

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| `play()` in the app’s `src/rules`, and a shared file of helpers | `play()` in `core`. Adverts and the purchase are in `@ld/native`, the saved game in `@ld/offline` | It is how every game here is set up |
| Friends’ times by link | Links, or a code to paste. Nothing is sent to a server | The game works offline with no account and nothing to run or pay for. A result says a time and nothing checks it, beyond that nobody can beat the machine |
| Four lines of the table on the home screen | Four, or three or two on a short phone, always with yours and the quickest | The car and the buttons have to fit too |
| “Clear the pit lane” sells no adverts and four cars | And every daily stop that was missed | The board lists it |
| Settings on the canvas | The same, with counts, restore, forgetting your times and an About group | Every app here has them |
| The slow first practice ends at Home | It says “That’s all five” and offers full speed or today’s stop | Somebody who has just learned it wants to go again |
| Purple for a best | Never on your own black line in a table, where it cannot be read | It would fail the contrast check |
| Turn off the phone’s edge swipes | The page takes every touch on this screen, and Android’s Back does nothing while a pad is held | Turning them off altogether needs native code. Try it on phones first |

## Decisions still open

| Question | What it does today |
| --- | --- |
| One go a day, or best of three? | One, as the spec has it |
| Does the phone have to be flat on a table? | It has not been held yet. The designs’ pads are at the bottom, for two thumbs, which leaves the swipe to a finger of a hand that is holding the phone |
| Is 2.2 the right wall? | It is a line on the chart and nothing else. The count called `stop_finished` answers it |

## Before it can go in a store

- A RevenueCat project with an entitlement called `clear_pit_lane`, and the £1.99 product in both stores.
- An AdMob account, its app ids in `app.meta.ts`, one ad unit for each phone, and its consent message set up.
- PostHog and Sentry keys, if the counts and crash reports are wanted.
- Privacy, terms and support pages, a web address (times then travel as links), and the Apple team id in `app.meta.ts`.
- [The store page](../reference/store-page.md), its pictures, and `store-notes/<version>.md`.
- Somebody to check that the name is free.

## Not tested

It has been played in Chromium only, at phone sizes down to 320 by 568, mostly by a test that makes up its fingers, and
once with two real touches at the same time. It has not run on a phone or in Safari, or been held in a hand. It has not
been tried with a screen reader, a real purchase or a real advert. Nobody has listened to the sounds. The iOS and Android
projects have not been compiled: there is no Xcode or Android SDK where this was built.
