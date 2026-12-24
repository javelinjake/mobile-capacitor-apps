# Version one: three pubs and tonight’s run

Status: built
Size: large
Summary: The whole game in the spec, playable from the first throw to the last landlord: three pubs, six landlords, 40 beer mats, tonight’s run with mates’ tables, the cabinet, the comfort settings and the one purchase.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas
(“Treble Top”, thirteen boards, the logo and a playable run).

## What is in it

- **The rules**, in `core`: the playable run’s own rules, ported to plain functions. 40,000 matches (348,570 darts)
  thrown through both gave the same answer every time. Copycat, and Free sample held with Boomerang, were left out of
  that check, because they were changed on purpose (below).
- **The throw**: the last 90 ms of the finger, a sight that is locked unless the finger is clearly sliding, and speeds
  divided by the size of the board on the screen, so a tablet does not throw harder than a phone.
- **Every screen on the canvas**, the icon and logo from code, and the iOS and Android projects.
- **Tonight’s run**: the date is the seed. Mates’ tables are a small server (`apps/treble-top/api`): a code, a first
  name, matches won and darts used.
- **Comfort**: tap to throw, flick strength set from the three warm-up darts, left-handed, a spoken score, lines on the
  red beds, less movement, and a keyboard.
- **The purchase**, restoring it, a share picture, and seven anonymous counts that are off until allowed.
- **All ten tests the spec lists**, and the flicked match in Playwright.

## The simulator’s tables, to compare with the spec

500 runs each. The spec’s number is in brackets. `pnpm --filter @ld/treble-top-core simulate` prints them.

| Player | Hits treble 20 | Three-dart average |
| --- | --- | --- |
| Beginner | 11% (10%) | 70 (70) |
| Regular | 26% (26%) | 91 (91) |
| Expert | 46% (46%) | 115 (115) |

| Player | Wins match one | Wins the run, picking at random | Wins the run, picking well |
| --- | --- | --- | --- |
| Beginner | 91% (92%) | 2% (2%) | 13% (13%) |
| Regular | | 25% | 76% |
| Expert | | 65% | 97% |

| The spec’s rule | Result |
| --- | --- |
| A beginner wins match one in 85% to 95% of runs | Passes: 91% |
| A regular picking at random wins 15% to 30% of runs | Passes: 25% |
| No mat adds more than twice what the middle one does | **Fails, for two mats** |

### The rule that fails

What each mat adds to a run when it is held from the start, for a regular picking the rest at random. 3,000 runs each,
against 5.88 matches without:

| Mat | Matches more | Against the middle |
| --- | --- | --- |
| Low road (numbers under 10 score triple) | +2.71 | 2.4 times |
| Fat trebles | +2.33 | 2.1 times |
| Big bull | +1.67 | 1.5 times |
| The middle of the 39 (Ton up, Lock-in, Chalk dust) | about +1.1 | |

The numbers are the playable’s, which the spec calls tested and says to port first, and the card’s words are the
owner’s, so they were left alone. Scoring **double** instead of triple brings Low road to +1.40, inside the rule. That
is `lowRoad.times` in `core/src/numbers.ts`, the words on its card in `core/src/mats/board-mats.ts`, and its two tests.
Fat trebles is close enough to watch rather than change.

## The build order was not followed

The spec says to build the throw, on a real phone, and wait until ten people get better at it. Its first prompt asks
for step 1 only. Everything up to the shop is written. **None of the finish lines that need people or phones has been
crossed:**

| Step | Still to do |
| --- | --- |
| 1. The throw | Ten people hit treble 20 more often in minute ten than in minute one, on a real iPhone and a cheap Android |
| 2. One pub | People who lose press “Have another go” without being asked |
| 3. The whole run | The third balance rule, above |
| 4. The cabinet | Somebody changes how they play to chase a mat |
| 5. Tonight’s run | Two phones get the same landlords and offers. A test shows two saves do |
| 6. Comfort | Someone who can’t flick finishes a pub |
| 7. The shop | A test purchase and a restore on an iPhone and an Android phone |
| 8. Closed test | 14 days with testers and no crash left open |

The order still matters. If the throw does not feel fair on a phone, change `core/src/numbers.ts` before anything else
here is polished.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| Rules in the app’s `src/rules`, a new `packages/game-kit` | Rules in `core`, and the repo’s own packages | It is how every game here is set up. What was missing went into `@ld/offline`, `@ld/native`, `@ld/utils`, `@ld/game` and `@ld/react-utils` |
| Which 20 mats are free is “marked in `mats.ts`”, and the list was not in the spec | **Chosen while building**: Fat trebles, Fat doubles, Big bull, Lucky sevens; Spare dart, Heavy tips, Straight flights, Golden dart, Last orders; Odd job, Even money, Hat trick, Same again, Ton up, Small change, Warming up; On the house, Dog leg, Lock-in, Chalk dust | Some of each colour, and only ones that make sense at once. `free` on each mat |
| A line for each landlord, with only Spinning Norm’s written | The other five were written while building | They need the owner’s ear. `core/src/landlords/landlords.ts` |
| A real recorded thud | Four thuds made in code | There is nothing to record here. The files go in `src/lib/sounds` |
| The offers come from one stream of chance | They depend only on the seed and the match, less what is held | Otherwise a dart thrown differently would change what your mates are offered |
| Copycat copies the last mat picked before it | It looks past mats a second one would do nothing for, and its card says what it copies | A Copycat that does nothing looks broken |
| Free sample with Boomerang | A dart comes back once at most | The two together gave a dart back twice |
| The throw uses where the sight was 130 ms before the finger lifted | The sight does not move in a flick at all. It follows a finger only once that is clearly sliding, and locks again when the finger rests | On a phone it could be seen to move, and a slow flick threw from the wrong place. See [the first playtest](../playtests/2026-12-24.md) |
| The Anchor is free | **The Lamb and Flag is free too**, so six matches of the nine. The £4.99 opens The Crooked Arm, the other 20 mats and tonight’s run | Asked for after the first playtest. `free` on each pub in `core/src/landlords/landlords.ts` |
| Any flick counts | A finger that has stopped for 90 ms before it lifts does not throw | Changing your mind should not cost a dart |
| A dart won for each pub cleared without a miss | One set a pub: Union, Feather, Disco, in that order | |
| A mat is found when it is seen | When it is picked | “What you’ve found” is then what you’ve played with |
| Losing the last dart goes straight to the next screen | The dart is shown for 0.9 seconds first | You want to see it land |
| The buy screen’s price | Nothing on the web, where there is no shop | A price nobody can pay is a dead end |
| Tick boxes in Settings | The repo’s switches, with a Sound switch and an About group | Every app here has them |
| Pause | “Stop for now. It’ll keep your place” | Android’s Back needs somewhere to go |

## What the server can and cannot tell

It throws a night’s darts again by the same rules, with that night’s landlords and offers, and refuses a score that
does not match. It cannot tell whether a landing spot came from a thumb, so somebody determined could send perfect
darts. That is fine between mates, and would not be for a public table, which is why there is not one. The first score
of a night stands. A night is taken up to a day either side of the server’s date, for time zones. A table seats 20, and
a player can be on five.

## Decisions still open

| Question | What it does today |
| --- | --- |
| Should tonight’s run be free, to pull people back daily? | The first one opened is free. After that it comes with the £4.99 |
| “Beer mat” or “coaster” in America? | Beer mat |
| Does Steam need its own throw? | Not built. A mouse flick and the keyboard both work |
| Does Treble Top stay as the name? Nobody has checked trademarks | The app id is `uk.co.lewisdigital.trebletop` and cannot change once it is in a store |

## Before it can go in a store

- A RevenueCat project with an entitlement called `whole_game`, and the £4.99 product in both stores.
- The api hosted with its own database, its address in `app.meta.ts`, and `deployable` turned on in `apps.config.json`.
- **A fault in the shared sign-in to fix first**: about ten people making a guest at the same moment can freeze an api
  until it restarts. It was found while testing a full table, it is older than this game, and it affects every app here
  that has an api.
- PostHog and Sentry keys, if the counts and crash reports are wanted.
- Privacy, terms and support pages, a web address, and the Apple team id in `app.meta.ts`.
- [The store page](../reference/store-page.md), its pictures, and `store-notes/<version>.md`.

## Not tested

It has been played in Chromium only, at phone, small phone and iPad sizes, and by the owner on an Android phone with the
playtest build ([notes](../playtests/2026-12-24.md)). The iOS project has not been compiled. Nor has it run in Safari,
with a screen reader or with a real purchase.
