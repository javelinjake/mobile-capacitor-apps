
# Not Next to Keith: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's design canvas.

## The game on one page

One wedding a day, one table, and a family that can’t sit next to each other. Read the clues, seat every guest, and find the one arrangement nobody sulks about. Keith is always coming.

| Part | Decision |
| --- | --- |
| Player | Anyone who does a daily word or logic puzzle over coffee |
| One puzzle | 6, 8 or 10 seats, 3 to 9 clues, about 2 to 8 minutes (to be timed in the first test) |
| You win when | Every chair is full and every clue is met. There’s only ever one answer. |
| You can’t lose | Clashes glow red and can be moved. No lives, no timer. |
| Why they return | A new wedding each day, a streak, and a family you get to know |
| Price | Free with ads and rewarded hints. £3.99 once removes ads and opens the archive. |
| Platforms | iPhone and Android, portrait. Works offline. |
| Built with | TypeScript and React in the existing Capacitor monorepo |

In version one: a daily wedding, 60 archive weddings in three sizes, a two-puzzle introduction, hints, pencil marks, undo, share picture, streak, the family album, English only.

Not in version one: making your own wedding, two tables, multiplayer, accounts, leaderboards, themed packs.

## Rules

One guest per chair, every clue met, and it always works out by reasoning alone.

1. The table is round. Seats are numbered clockwise and everybody faces the middle, so the chair on your left is the next one clockwise.
2. The couple are already seated side by side at the top and can’t be moved.
3. Some chairs are near something: the cake, the speaker, the kitchen door or the way out.
4. Drag a guest to a chair, or tap the guest and then the chair. Dropping onto somebody swaps the two.
5. A clue turns green when it’s met, stays grey while someone in it is still standing, and turns red when it’s broken.
6. Two guests who clash get a red zigzag between their chairs. Nothing stops you leaving them there.
7. Tap a seated guest to light up only their clues.
8. Hold an empty chair to pencil in up to three possible guests.
9. Fill every chair with no red and the wedding is done.

### The seven kinds of clue

Each kind has one rule in code and many ways of being said, so the family stays funny without new logic.

| Kind | Rule | How it might read |
| --- | --- | --- |
| apart | Not in neighbouring chairs | Keith can’t sit next to Auntie Jean |
| together | In neighbouring chairs | Chloe won’t sit anywhere without Marcus |
| opposite | Straight across the table | Mo sits opposite Dev, so they can carry on arguing |
| leftOf | Next chair clockwise from someone | Sofia has bagged the chair on Dev’s left |
| oneBetween | Exactly one person between them | Bev and Ray want one person between them, as a referee |
| atFeature | In a chair near something | Nan needs to see the cake |
| notAtFeature | Not in a chair near something | Keep Keith away from the kitchen |

### Hints

A hint never just places a guest. It lights up the clues that matter and says why: “Nan has to be by the cake. Only two chairs are.” One is free each wedding. After that, watch an ad or carry on without.

### The streak

Finish today’s wedding before midnight, phone time, and the streak goes up by one. Hints don’t break it. Miss a day and it goes back to zero, but the best streak is kept.

## Screens

Eleven screens, the logo, a parts sheet and a playable wedding are on the design canvas. Every link below opens that screen.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Playable wedding | Feel the puzzle with a real, checked table | Drag, tap and tap, swapping, clashes and hints all work. Use it as the reference. |
| Home | One big button for today | Once today’s done, the card shows the finished table and “Share the damage” instead |
| First wedding | Teaches dragging and clues | Six seats, three already filled. Nan does the talking. |
| A new table | Where every puzzle starts | Guests stand above the clues, close to the table |
| A clash | Shows what’s wrong and who you’re holding | Red zigzag, red clue, and an outline on the picked-up guest’s clues |
| A hint | Teaches the reasoning | Lights up chairs and clues. Never places anyone. |
| Solved | The payoff | A line from the family, the time, and how often you moved Keith |
| Share picture | Gets it into group chats | No seating shown, so nothing’s spoiled. Drawn at 1080 × 1200. |
| Archive | Missed days and 60 extra weddings | Three from each size are free to try. The rest open with the purchase. |
| The family | A reason to keep going | Tapping a portrait opens their story |
| Remove ads | The one purchase | Price text comes from the store, never typed in |
| Settings | Comfort and access | The daily reminder is off until they turn it on |
| Parts and rules | Colours, type, chair and clue states, movement | Build this first as a page of components |
| Logo and icon | The store and the home screen | Keith, between two chairs nobody wants |

## Content

The computer makes the puzzles. People make the family. Fourteen relatives turn up again and again, so by week two you know exactly why Jean won’t sit there.

### The family

| Relative | Who they are | Usually wants |
| --- | --- | --- |
| Keith | Everybody’s uncle. Means well, loudly. | To be by the kitchen |
| Auntie Jean | Hasn’t spoken to Keith since 2009 | To be nowhere near Keith |
| Nan | Runs the family from a chair | To see the cake |
| Mo | Best man at every wedding, somehow | To face his brother |
| Dev | Mo’s brother. Same argument since 1998. | To face Mo |
| Sofia | Dev’s girlfriend. The hat’s non-negotiable. | Room for the hat |
| Ray | Bev’s ex | Someone in between |
| Bev | Brings her own wine | Someone in between |
| Tony | Has a taxi at ten | The chair by the door |
| Pat | Nobody’s sure whose side they’re on | Not to be asked |
| Chloe and Marcus | Married in your very first puzzle | Each other |
| Priya and Tom | Today’s couple | A quiet life |

The couple changes each day. Any two relatives without a feud can be married off, and their story moves on the next time you see them.

### Clue wording

Write at least six versions of each kind. The name slots are filled in by the game.

| Kind | Versions to start with |
| --- | --- |
| apart | “{a} can’t sit next to {b}” / “{a} and {b} have had words” / “Not {a} beside {b}. Not again.” |
| together | “{a} won’t sit anywhere without {b}” / “{a}’s promised to mind {b}, so side by side” |
| opposite | “{a} sits opposite {b}” / “{a} wants {b} straight across the table” |
| leftOf | “{a}’s bagged the chair on {b}’s left” / “{b} hears better with {a} on the left” |
| oneBetween | “One person between {a} and {b}, as a referee” / “{a} and {b}, with somebody in the middle” |
| atFeature | “{a} needs to see the cake” / “{a} wants the chair by the door” |
| notAtFeature | “Keep {a} away from the kitchen” / “Don’t put {a} by the speaker” |

Three rules for writing them:

1. It must have only one meaning. Tapping a clue always shows the plain version, such as “Not in neighbouring chairs”.
2. 38 characters or fewer, so it fits on one line at the normal size.
3. No jokes about looks, weight, faith, money or where anyone’s from. Everybody’s petty, nobody’s a punchline.

### Family stories

Five feuds, five pieces each. A piece turns up after a wedding with both people in it.

1. The trouble with Keith. The marrow, the caravan, the toast, the cat, what Nan knows.
2. Mo and Dev. A board game, 1998. One of them moved a piece.
3. Bev and Ray. The divorce was fine. The air fryer wasn’t.
4. The hat. Where it came from, and who’s been sitting behind it.
5. Pat. Whose side? Nobody finds out. That’s the ending.

### After each wedding

One line from the family, picked by who ended up next to whom. If Nan’s between Keith and Jean: “I’ll sit between them. I’ve done it since 2009.” Start with 60 lines.

## The puzzle generator

Puzzles are made ahead of time on your computer, checked, and shipped as files. The phone never makes one, so a bad puzzle can’t reach a player.

(The original has a small flow chart here: lay a table, pick clues, solve, grade, keep or start again, write the file.)

A working version was built and run for this spec. It made 2,000 weddings in each size and every single one had exactly one answer.

| Size | Clues, fewest to most | Solvable without guessing | Good enough to ship | Time for 2,000 |
| --- | --- | --- | --- | --- |
| 6 seats | 3 to 6 | 89% | 55% | 0.3 seconds |
| 8 seats | 4 to 9 | 72% | 71% | 1.1 seconds |
| 10 seats | 6 to 11 | 58% | 58% | 6.3 seconds |

The clue counts are for the ones worth shipping. Drop any with more than nine clues, so the list never needs much scrolling. “Good enough” means it needs no guessing and uses at least three kinds of clue. A year needs 104 small, 157 medium and 104 large, so one run covers several years.

### What makes a wedding easy or hard

The grader solves each puzzle by crossing out chairs, over and over, the way a person would. Two numbers come out:

- Tries: how many times it had to guess. Anything above zero is thrown away.
- Rounds: how many passes it needed. One or two is gentle, five or more is a proper sit-down.

### The week

| Days | Seats | Rounds |
| --- | --- | --- |
| Monday, Tuesday | 6 | 1 to 2 |
| Wednesday, Thursday | 8 | 1 to 2 |
| Friday | 8 | 3 or more |
| Saturday | 10 | 2 to 3 |
| Sunday | 10 | 4 or more |

Weekends are big because that’s when weddings are. The rounds are a starting point. Reorder them once real people have been timed.

### Today’s table, worked through

This is the wedding in the designs and the playable board. Seats run clockwise from 0, with Priya in 0 and Tom in 1. The cake’s by 3 and 4, the kitchen by 5, the speaker by 6.

1. Sofia’s on Dev’s left, so the chair after Dev’s must be free. That rules out 7.
2. Put Dev in 2 and Sofia’s in 3, so Nan has to take 4, right beside Sofia. They’ve had words. Put Dev in 3 and Sofia’s in 4, so Nan gets no cake. That leaves Dev in 6 and Sofia in 7.
3. Mo’s opposite Dev, so Mo’s in 2.
4. Chairs 3, 4 and 5 are left. Nan needs cake and Keith can’t have the kitchen, so Jean’s in 5.
5. Keith can’t be next to Jean, so he’s in 3 and Nan’s in 4, between them.

The order round the table: Priya, Tom, Mo, Keith, Nan, Jean, Dev, Sofia.

## Money

Free every day, with ads kept away from the table. £3.99 once removes them and opens the archive.

| Question | Answer |
| --- | --- |
| What’s free | Every daily wedding, the family album, and three archive weddings in each size |
| Where ads show | One full-screen ad after a wedding is solved, at most twice a day. Never at the table and never before a puzzle. |
| Hints | One free each wedding. More for watching an ad. |
| The purchase | £3.99, one-off: no ads, unlimited hints, 60 archive weddings, every daily you missed |
| When it asks | On the archive page, and once after the seventh wedding. Never as a pop-up mid-puzzle. |
| Restore | On the purchase page and in settings. Apple requires it. |

Ads bring paperwork that the purchase doesn’t. In the UK and EU you need a consent screen before any ad loads, and iPhones ask separately about tracking. Google’s ad kit includes the consent screen. Check both sets of rules when you reach that step, because they change.

If that feels like too much for a first release, launch with no ads at all: seven free weddings, then £3.99. It earns less from people who never pay, and saves the most awkward part of the build.

## How to build it

Two separate pieces: a small tool on your computer that makes weddings, and an app that shows them. They share one file of rules, so a clue can never mean one thing to the maker and another to the player.

### Where it lives

This goes in the existing Capacitor React monorepo as a new app, with one small shared package that later games can use too. Capacitor’s own docs now list version 9 as current. It needs Node 24, Xcode 27 and iOS 16 or later, so check which version the monorepo is on before starting.

```text
apps/not-next-to-keith/
  src/
    rules/        clue-holds.ts  neighbours.ts  table.ts  streak.ts  today.ts
    weddings/     daily-2027.json  archive.json  first-two.json
    family/       people.ts  wording.ts  stories.ts  after-lines.ts
    screens/      Home  Table  Solved  Archive  Family  RemoveAds  Settings
    parts/        RoundTable  Chair  Guest  ClueList  Zigzag  HintSheet
    state/        table-store.ts  save.ts
    faces/        one SVG component per relative
  tools/          generate.ts  solve.ts  grade.ts  pick-week.ts  read-aloud.ts
packages/game-kit/
  save.ts  store.ts  share-image.ts  feel.ts  settings.ts  events.ts  ads.ts
```

### Data

```ts
export type Person = 'keith' | 'jean' | 'nan' /* and the rest */
export type Feature = 'cake' | 'kitchen' | 'speaker' | 'door'

export type Clue =
  | { kind: 'apart' | 'together' | 'opposite' | 'leftOf' | 'oneBetween'; a: Person; b: Person }
  | { kind: 'atFeature' | 'notAtFeature'; a: Person; feature: Feature }

export type Wedding = {
  id: string                          // '2027-01-04' or 'hall-07'
  seats: 6 | 8 | 10
  couple: [Person, Person]            // always chairs 0 and 1
  guests: Person[]
  features: Partial<Record<Feature, number[]>>
  clues: (Clue & { words: string })[]
  answer: Person[]                    // index is the chair
  hints: Hint[]
  rounds: number
}

export type Hint = { says: string; clues: number[]; chairs: number[] }

export type Seating = Partial<Record<Person, number>>

export type Save = {
  version: 1
  noAds: boolean
  solved: Record<string, { seconds: number; keithMoves: number; hints: number }>
  streak: number
  bestStreak: number
  lastDaily?: string
  pieces: string[]                    // family story pieces found
  table?: { wedding: string; seating: Seating; pencil: Record<number, Person[]> }
  settings: Settings
}
```

### The heart of it

One function answers “is this clue met?” with yes, no or not yet. The game, the solver and the grader all call it.

```ts
export function clueHolds(clue: Clue, seating: Seating, wedding: Wedding) {
  const a = seating[clue.a]
  if (a === undefined) return 'not yet'

  if (clue.kind === 'atFeature') return yesNo(isNear(wedding, a, clue.feature))
  if (clue.kind === 'notAtFeature') return yesNo(!isNear(wedding, a, clue.feature))

  const b = seating[clue.b]
  if (b === undefined) return 'not yet'

  const apart = seatsBetween(a, b, wedding.seats)   // 1 means side by side
  switch (clue.kind) {
    case 'apart':      return yesNo(apart !== 1)
    case 'together':   return yesNo(apart === 1)
    case 'opposite':   return yesNo(apart === wedding.seats / 2)
    case 'oneBetween': return yesNo(apart === 2)
    case 'leftOf':     return yesNo(a === (b + 1) % wedding.seats)
  }
}
```

The solver tries each guest in each free chair and backs out the moment any clue says no. It stops as soon as it finds a second answer, because two is already too many.

### Dragging

Use pointer events. Work out the nearest chair from the finger’s position, light it up within 50 pixels, and let go to drop. Tap-then-tap uses the same seat(person, chair) function, so both ways always behave the same.

### Which wedding is today’s

Look up today’s date, phone time, in daily-2027.json. Ship a year at a time and add the next year in an update by November. If a phone’s date runs past the file, fall back to an archive wedding rather than showing nothing.

## Access, sound, privacy and the store page

### Access

- Dragging is never the only way. Tap a guest, tap a chair. It works the same with a keyboard or a switch.
- Clue states use a tick, a cross and a dot as well as colour.
- Screen readers hear chairs as places: “Chair 5, near the cake, Keith. Next to Mo and Nan.” Moving someone reads out any clue it breaks.
- Everyone wears a name badge at the table, so nobody has to tell faces apart.
- Larger clues sets them at 20 points and lets the list scroll.
- Text meets 4.5 to 1 contrast. Chairs are 60 pixels across.

### Sound

Chair legs on a wooden floor, a glass being tapped, one cough for a clash, a small cheer at the end. A pub piano plays on the home screen only. Everything respects the silent switch.

### Reminder

Off until they turn it on, after the third wedding. One a day, at a time they pick, never after the day’s wedding is done. “Chloe and Marcus are waiting. So is Keith.”

### Privacy

No account. The app’s own counts are anonymous and off until allowed.

| Event | With | Answers |
| --- | --- | --- |
| wedding_started | id, seats | Which days do people play? |
| wedding_solved | id, seconds, hints, Keith moves | Is Sunday too hard? |
| wedding_left | id, clues met | Where do people give up? |
| hint_used | id, hint number | Which step is unclear? |
| shared | id | Does the picture travel? |
| remove_ads_seen | from where | Is it being asked at the right time? |
| remove_ads_bought | from where | What sells it? |

If ads go in, the ad company collects its own data. That has to be declared on both stores’ privacy forms.

### Store page

| Field | Text |
| --- | --- |
| Name | Not Next to Keith |
| Subtitle | A daily seating plan puzzle |
| First line | One table. Eight guests. One of them’s Keith. |
| Pictures | 1 the clash, 2 the clues, 3 “Nobody’s crying”, 4 the family album, 5 the share picture |
| Search words | seating, wedding, logic, daily, puzzle, deduction, table, family |

A web search on 24 December 2026 found no game with this name. Nobody has checked trademarks yet.

## Tests

A test is a small program that sets up one moment, does one thing, and complains if the answer is wrong. For a puzzle game they matter more than usual, because one broken wedding ruins that day for everybody.

### How one works

```ts
import { describe, expect, it } from 'vitest'
import { clueHolds } from './clue-holds'
import { weddingWith } from './test-helpers'

describe('sitting on someone\'s left', () => {
  it('means the next chair clockwise', () => {
    // 1. Set up: a table of eight, one clue
    const wedding = weddingWith({ seats: 8 })
    const clue = { kind: 'leftOf', a: 'sofia', b: 'dev' } as const

    // 2. Do one thing: seat Dev in 7 and Sofia in 0
    const result = clueHolds(clue, { dev: 7, sofia: 0 }, wedding)

    // 3. Check: it wraps round from the last chair to the first
    expect(result).toBe('yes')
  })
})
```

- describe groups checks about one idea. it says what should be true, in plain words.
- The example picks chairs 7 and 0 on purpose. The join between the last chair and the first is where round tables go wrong.
- expect(...).toBe(...) is the check itself. When it fails, you see what you expected and what you got.

Run pnpm test --watch (or your package manager’s version) and leave it open while you work. To prove a test is doing its job, break the rule on purpose and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Chairs 0 and 7 are neighbours at a table of eight | The join in the circle |
| Opposite works at 6, 8 and 10 seats | Different sums each time |
| Left is clockwise, not anticlockwise | Easy to flip, impossible to spot by eye |
| A clue with someone still standing says “not yet” | Stops early red crosses |
| Dropping onto a guest swaps the two | The most common move |
| The couple can’t be moved | They look like everybody else |
| The solver finds exactly one answer for today’s table | The puzzle worked through in this document |
| The solver finds two answers when a clue is removed | Proves it isn’t always saying “one” |
| Solving before midnight adds one to the streak, once | Streak bugs lose players |
| Missing a day resets it, and the best is kept | Same |

### Checking every wedding

pnpm check:weddings opens every shipped file and fails if any wedding has no answer or more than one, needs a guess, has a clue over 38 characters, uses a date twice, or skips a date. Run it with the tests, so a bad file can’t be released.

### Reading them by eye

read-aloud.ts prints a week of weddings as plain sentences. Skim them before shipping. A computer can prove a puzzle works. It can’t tell you it’s boring.

### Checking the real thing

One Playwright test to begin with: open today’s wedding, seat everyone from the answer in the file, see “Nobody’s crying”, go home, see the streak at one.

## Build order

Find out if people finish ten before building a single menu. Each step has a finish line, and you don’t start the next one until you’ve crossed it.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. Ten weddings on a web page | The table, clues, dragging. No menus. | 12 of 20 people finish at least five, and some ask for more |
| 2. The maker | Generator, solver, grader, all tests | A year of weddings passes the check, and you’ve read a month aloud |
| 3. The daily | Home, today’s wedding, streak, saving, solved page | You play it every morning for a week without making yourself |
| 4. Teaching | Two introduction weddings, hints | Three people who’ve never played finish day one with no help |
| 5. The family | Faces, wording, after-lines, stories, album | Someone tells you about Keith as if they know him |
| 6. The shop | Archive, purchase, restore, share picture, settings, sound | A test purchase and a restore both work on iPhone and Android |
| 7. Ads | Consent screen, one ad after a win, rewarded hints | Saying no to consent still gives a working game |
| 8. Closed test | Store pages, privacy forms, crash reports | 14 days with testers and no crash left open |
| 9. Launch |  | Live on both stores |

Step 7 can move to after launch. Step 8 has a rule attached: a personal Google Play account opened after 13 November 2023 needs at least 12 testers opted in for 14 days in a row before it can release. Google then usually takes up to a week to review.

## Still to decide, and how to start

### Decisions

- [ ] Is it Not Next to Keith, or Seating Plan? Everything here uses Keith. The rules don’t change either way.
- [ ] Ads at launch, or purchase only to begin with?
- [ ] Does the game need a trademark search before the name goes on a store page?
- [ ] Should clashes show straight away, or only when the table’s full? Try both in step 1.

### First prompt for Claude Code

Start in planning mode, with this document in the repo as docs/not-next-to-keith.md.

```text
Read docs/not-next-to-keith.md all the way through before writing anything.

We're doing step 1 of the build order only: ten weddings on a web page.

Create apps/not-next-to-keith in this monorepo, following the way the other
apps are set up. Then build:
- the types from "Data", and clue-holds.ts and neighbours.ts with tests
- tools/solve.ts, tested against the table worked through in
  "The puzzle generator"
- a basic tools/generate.ts, enough to make ten weddings: four small,
  four medium, two large, all solvable without guessing
- one screen: the table, the clues, drag and tap, clashes, the solved line
No menus, no saving, no ads, no hints yet.

How I like code written:
- Small functions with plain names. One job each.
- No clever one-liners. Someone new should follow it on first read.
- Rules never import React.
- Explain each test to me in a sentence as you add it.

Show me the plan and the file list first. Stop when all ten are playable
in the browser and the tests pass.
```
