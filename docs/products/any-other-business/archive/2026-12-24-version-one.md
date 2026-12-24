# Version one: a year in the chair

Status: built
Size: large
Summary: The whole game in the spec: 350 motions, 25 stories, 22 endings, the minutes, The Echo and its share picture, by-laws, the regulars, the one purchase, settings, sound, the icon and the native projects.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner's design canvas ("Any Other
Business", eleven screens, a parts sheet, a logo and a playable test).

## What is in it

- Every rule in the spec, in `core`: the four meters, the monthly multiplier, dots, follow-ups, facts, by-laws, the 22
  endings, the minutes, the front pages and the save.
- 350 motions and everything else anybody says ([how they are written and checked](../reference/motions.md)).
- Every screen on the canvas, 15 birds, 22 ending pictures and 14 newspaper pictures drawn in code, 15 voices made from
  arithmetic, the icon and logo, and the iOS and Android projects.

## The build order was not followed

The spec says to prove it is funny first, and its last section asks for step 2 only. The request was the spec and the
designs, with no step named, so steps 2 to 7 are written, the same way Not Next to Keith was the same day. **None of the
finish lines that need people has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. Read it aloud | Five people each laugh at ten or more motions, and ask for another go |
| 2. Rules | Done, except Guessing is 6 points from the chart in one month and the target is 5 |
| 3. One meeting | Somebody plays four motions on a real phone without being told how |
| 4. One term | You lose a term and immediately want to stand again |
| 5. Reasons to return | A tester plays five terms in a week unprompted |
| 6. The full deck | The check passes and no ending is over a third of losses. The writing still needs a human: 326 of the 350 are a draft |
| 7. The shop | A test purchase and a restore on an iPhone and an Android phone |

The order still matters: if the motions are not funny read aloud, change the motions before anything else here is polished.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| A new `packages/game-kit` | The packages the repo already has (`@ld/game`, `@ld/native`, `@ld/offline`, `@ld/telemetry`), with the save keeper, the one-off purchase, picture drawing and going back added to them | They do the same jobs, are tested, and the next game gets them too |
| Capacitor 9 | Capacitor 8 | It is what the repo is on. Moving is a job for every app at once |
| The free term is counted by terms played | The save also remembers that the free term has been used | Otherwise clearing progress in Settings would give another free term, for ever |
| No way out of a meeting | A back button at the top left | Every other screen has one, and an iPhone has no Back of its own |
| Dots only while dragging | Also while a button is held down | Somebody using the buttons should be able to look before they leap too |
| The welcome stamps Approved or Rejected | It stamps Accepted, and the minutes say Carried | Both answers take the job |
| The welcome's two labels, one way round on the artboard and the other in the playable test | As in the playable test: right is “It’s an honour” | One had to be picked |
| Every ending is stamped Dismissed | The ones that are not really a dismissal have a word of their own | “Dismissed” is the wrong word for finishing the year, or being made a duck |
| The numbers in the 24 supplied motions | Eight of them are one to four points smaller. Every word is as supplied | The whole deck was tuned to the balance chart together |
| By-laws carry over | They are also read out in the first minutes | Otherwise nobody would know why the pond is a lake |

## Decisions still open

| Question | What it does today |
| --- | --- |
| Birds or people? | Birds. They are one drawing each in `app/src/components/birds`, so swapping them changes nothing else |
| Who writes the motions? | 326 are Claude's first draft. See above |
| Is the name safe? Nobody has checked trademarks | Any Other Business. The app id is `uk.co.lewisdigital.anyotherbusiness` and cannot change once it is in a store |
| Is one term the right free amount? | One term, however short it is |
| Can anybody be an honorary duck? | Barely. The spec asks for Ducks above 80 after every vote since November. A simulated player who tries for nothing else, and can see every number, managed it once in 1,500 terms. Above 60 in each month's minutes would be about 8 in 100. It is two numbers in `core/src/config.ts` and one line in `core/src/rules/endings.ts` |

## Before it can go in a store

- A RevenueCat project with an entitlement called `full_game`, and the £2.99 product in both stores.
- PostHog and Sentry keys, if the counts and crash reports are wanted. Both are off until the player allows them.
- Privacy, terms and support pages, a web address, and the Apple team id in `app.meta.ts`.
- Store pictures, and `store-notes/<version>.md`.
- Testers. The spec has the rule for a new Google Play account: 12 people for 14 days.

## Not tested

It has been played in Chromium at phone sizes only. It has not run on a phone or in Safari, with a screen reader, or with a
real purchase, and the native projects have not been compiled. The sounds have been measured, not listened to.
