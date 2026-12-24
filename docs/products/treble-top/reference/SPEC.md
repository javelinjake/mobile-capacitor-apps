# Treble Top: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The links go to the owner's design canvas.

Flick real darts at a board that won’t behave. Beat each landlord’s target, pick a rule to break, and move on to the next pub. This is everything needed to build version one.

## The game on one page

You throw real darts with your thumb and break the rules of the board as you go. A run is nine matches across three pubs, and it takes about ten minutes.

| Part | Decision |
| --- | --- |
| Player | People who like Balatro’s rule-breaking and want something physical to do with it |
| One match | Nine darts to reach a target score |
| One run | Three pubs, three matches in each, a landlord with a nasty rule at the end of every pub |
| You steer | Where the sight sits, how hard you flick, and which beer mat you take after a win |
| Losing | Miss a target and the run ends. You keep the mats and landlords you’ve found. |
| Price | First pub free, then £4.99 once. No ads. |
| Platforms | iPhone and Android. Steam later, with a mouse flick. |
| Built with | TypeScript, React and SVG in the existing Capacitor monorepo |

**In version one:** three pubs, six landlords, 40 beer mats, tonight’s run with a mates’ table, a trophy cabinet, four sets of darts, English only.

**Not in version one:** playing someone live, real player names or licences, custom darts, a story.

## Rules

The throw has to feel fair before anything else matters. A miss should always have a reason the player can see.

### The throw

1. Put a finger down and slide slowly to move the sight.
2. Flick up to throw. The game reads the last 90 milliseconds before the finger lifts.
3. Speed sets the height. 1.55 pixels a millisecond lands on the sight. A flick 10% quicker lands about 9 mm higher.
4. Angle sets left and right. Five degrees off lands about 7 mm to the side.
5. Every dart also wanders by around 3 mm, so two good flicks don’t land in the same hole.
6. Taps, sideways swipes and flicks shorter than 24 pixels don’t throw, and don’t cost a dart.

After each dart, the game says “A bit soft”, “Good weight” or “A bit hard”. That line does more for fairness than any other part of the screen.

### A match

- You get nine darts, in turns of three. Reach the target before they run out.
- Scoring is a real dartboard’s: singles, doubles, trebles, 25 and 50. Going over is fine.
- Win and you choose one of three beer mats. Each one changes a rule for the rest of the run.
- Lose one match and the run is over.

### Targets

| Pub | Match 1 | Match 2 | Landlord |
| --- | --- | --- | --- |
| The Anchor (free) | 150 | 190 | 235, or 190 against The Twins |
| The Lamb and Flag | 290 | 355 | 400 against Spinning Norm, 355 against Dim Dot |
| The Crooked Arm | 510 | 620 | 505 against Old Stan, 370 against Treble Trev |

### The order things happen in

With eight mats in play, order matters. It never changes:

1. Work out where the dart lands, including mats that steady or pull it.
2. Read what it hit on the board as it is now.
3. Apply mats that change the hit, such as 7s counting as 27s.
4. Apply the landlord’s rule.
5. Add points, then multiply.
6. Add bonuses for patterns, such as three in a row.
7. Round up if Chalk dust is in play.
8. At the end of a turn, check Ton up and Second wind.

## Screens

Thirteen boards and a playable run are on [the Treble Top page](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#page-treble) of the design canvas. Each link opens that screen.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| [Playable run](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#play-tt-00-play) | All nine matches, 40 mats and six landlords | The tested rules. Port these first. |
| [Home](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-01-home) | Carry on, tonight’s run, cabinet | “Carry on” only shows when there’s a run to carry on |
| [First throw](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-02-first) | Teach the throw once | Three free darts, then straight into The Anchor |
| [Match](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-03-match) | The main screen | Score, darts left, board, last dart, mats in play |
| [Landlord](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-04-landlord) | Meet the house rule before it bites | Face, one line, rule, target, your mats |
| [Landlord match](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-05-spin) | A match with a rule running | The board turns a fifth of a second after each dart lands |
| [Pick a mat](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-06-pick) | The reward | Three cards, one tap, no confirm |
| [Run over](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-07-over) | Lose well | How close it was, what you carried, what’s new |
| [Tonight’s run](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-08-daily) | One shared run a day | Same landlords and offers for everyone, one go |
| [Trophy cabinet](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-09-cabinet) | What you’ve beaten and earned | Landlords, darts, mats |
| [Beer mats](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-10-mats) | All 40, found or not | Tap one to read it. Say “not found yet” to screen readers. |
| [Buy the game](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-11-buy) | One price, once | Shows after The Anchor’s landlord is beaten |
| [Settings](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-12-settings) | Throwing help and sound | Flick or tap, flick strength, left-handed |
| [Colours, type and parts](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-13-parts) | The pieces | Colour values, mats, landlords, darts, board |

The [logo and app icon](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-06-treble-top-logo) are on the first set of boards.

## Content

All of it is written and working in the playable run. Upgrades are called beer mats, and colour says what kind each one is.

### Landlords

| Pub | Landlord | House rule |
| --- | --- | --- |
| The Anchor | Big Sheila | The bull’s shut. The middle scores nothing. |
| The Anchor | The Twins | No number counts twice in the same turn. |
| The Lamb and Flag | Spinning Norm | The board turns after every dart. |
| The Lamb and Flag | Dim Dot | The lights go out while you throw. |
| The Crooked Arm | Old Stan | Two darts a turn, not three. |
| The Crooked Arm | Treble Trev | Singles score nothing. |

Each run draws one landlord per pub.

### Board mats (green)

| Mat | What it does |
| --- | --- |
| Fat trebles | Trebles 20, 1 and 5 are three times as wide |
| Fat doubles | The double ring is twice as wide |
| Big bull | Both bull rings are twice as wide |
| Lucky sevens | 7s count as 27s |
| Good neighbours | 1s and 5s count as 20s |
| Lucky rim | Just missing the board counts as a double |
| Low road | Numbers under 10 score triple |
| Red light | Red beds score 15 more |

### Dart mats (blue)

| Mat | What it does |
| --- | --- |
| Spare dart | One more dart every match |
| Heavy tips | Darts wander half as much |
| Magnet tips | Darts drift 30% of the way to the last one |
| Straight flights | Half the drift from side to side |
| Slow hand | A third less error up and down |
| Golden dart | Your first dart each match scores triple |
| Last orders | Your last dart each match scores triple |
| Twin tips | Every fourth dart scores twice |
| Boomerang | Darts that miss the board come back, twice a match |
| Free sample | The first dart of each match doesn’t count as used |

### Scoring mats (gold)

| Mat | What it does |
| --- | --- |
| Odd job | Odd numbers score 12 more |
| Even money | Even numbers score 8 more |
| Hat trick | Three in a row in one number: 60 more |
| Round the clock | Each new number in a match: 8 more |
| Same again | Hit the same number as last time: 14 more |
| Treble trouble | Trebles count four times, not three |
| Double bubble | Doubles count four times, not two |
| Bull market | Each bull makes later darts score 12 more |
| Ton up | A turn of 100 or more: 40 extra |
| Small change | Singles score 6 more |
| Warming up | Each dart in a match scores 2 more than the last |
| Big finish | With 60 or less to get, darts score double |
| Neat pair | Two darts in a row within 12 mm: 20 more |

### Luck mats (purple)

| Mat | What it does |
| --- | --- |
| Shanghai | Single, double and treble of one number wins the match |
| Second wind | Once a match, a turn under 40 is thrown again |
| On the house | Targets are 8% lower |
| On the slate | Points over the target carry on, up to 60 |
| Dog leg | Missing the board scores 25 |
| The regular | Choose from four mats, not three |
| Lock-in | Lose once and play that match again |
| Copycat | Copies the last mat you picked before it |
| Chalk dust | Every score rounds up to the next 10 |

### New darts

Brass darts come with the game. Union, Feather and Disco are earned by winning a pub without missing the board. They only change how the darts look.

## The throw and the balance

The same rules that run the playable were played by three made-up players. They differ only in how steadily they flick.

### How often each one hits treble 20

| Player | How much their flick speed varies | Hits treble 20 | Three-dart average |
| --- | --- | --- | --- |
| Beginner | 30% | 10% | 70 |
| Regular | 13% | 26% | 91 |
| Expert | 6.5% | 46% | 115 |

That spread is the point. Practice more than quadruples your trebles, and no throw is ever certain.

### How far they get

*(A chart of 500 simulated runs for each kind of player. The numbers are in version one.)*

Beginners win their first match 92% of the time and beat the free pub in half their runs. Choosing mats well lifts a beginner from 2% to 13%, so the choices matter as much as the arm.

### Mats worth watching

The strongest five in the test were Hat trick, Fat trebles, Last orders, Golden dart and Warming up. The weakest were Second wind, The regular and Shanghai. None broke the game, but check these eight first if it feels lopsided.

These players always aim sensibly and never get nervous. Real people will do worse, so watch ten of them before moving a target.

## Money

One price, once, asked for at the best moment: just after you’ve beaten your first landlord.

| Free for good | £4.99 once |
| --- | --- |
| The Anchor, both its landlords, as many runs as you like | The Lamb and Flag and The Crooked Arm |
| The 20 mats marked `free` in `mats.ts` | All 40 mats |
| The first tonight’s run you open | Tonight’s run, every night |

- The [buy screen](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-tt-11-buy) appears the first time you beat The Anchor’s landlord, then from the locked pubs on Home. It never interrupts a match.
- Buying carries on the run you were in, with the mats you had.
- No ads, no coins, no paid darts. That’s the selling line, so keep it true.
- “Already bought it? Restore” is on the buy screen and in Settings. Apple requires a way to restore.
- The price comes from the store, not from the code, so it shows in the player’s own currency.

## How to build it

The rules are plain functions with no React in them. A screen calls `throwDart`, gets back where it landed and what it scored, and draws that.

Everything above `class Component` in `project/tt-00-play.dc.html`, on the design canvas, is tested JavaScript. Port it to TypeScript line for line before improving anything.

### Where it lives

```
apps/treble-top/
  src/rules/throw.ts       readFlick, land
  src/rules/board.ts       hitAt, sizes in real millimetres
  src/rules/mats.ts        the 40 mats, as data with small hooks
  src/rules/landlords.ts   the six house rules
  src/rules/run.ts         newRun, newMatch, throwDart, offer, winMatch
  src/screens/             one file per screen in the table above
  src/parts/               Board, Dart, Sight, BeerMat, LandlordFace
  scripts/simulate.ts      plays thousands of runs, prints the tables above
packages/game-kit/         shared: saving, buying, share pictures, settings rows, seeded random
```

`game-kit` is the same small package the first three specs use. Build it once, with whichever game goes first.

### Data

```ts
type Flick = { speed: number; angle: number; bend: number }   // px per ms, radians, px per 100 px
type Hit = { kind: 'single' | 'double' | 'treble' | 'outer' | 'bull' | 'miss'; number: number; times: number; points: number; x: number; y: number }

type Mat = {
  id: string; name: string; text: string; kind: 'board' | 'dart' | 'score' | 'luck'; free: boolean
  // every hook is optional, and each runs at one fixed point in the order
  board?: (b: Board) => void
  hit?: (h: Hit, m: Match) => void
  add?: (h: Hit, m: Match) => number
  times?: (h: Hit, m: Match) => number
  bonus?: (h: Hit, m: Match) => number
  turn?: (score: number) => number
}

type Run = { seed: number; match: number; mats: string[]; landlords: string[]; slate: number }
```

Save the `Run` after every dart, so a phone call or a crash never costs anyone a run.

### The heart of it

```ts
// points: the last 90 ms of the finger's path, in CSS pixels and milliseconds
export function land(aim: Point, flick: Flick, random: () => number): Point {
  const power = clamp(Math.log(flick.speed / 1.55) * 1.6, -1.6, 1.6)
  const wander = () => (random() + random() + random() - 1.5) * 1.15 * 5
  return {
    x: aim.x + flick.angle * 80.6 + flick.bend * 1.1 + wander(),
    y: aim.y - power * 55.8 + wander(),   // y grows downwards, as on screen
  }
}
```

The logarithm is there so that twice as fast and half as fast miss by the same amount in opposite directions.

### Three things that catch people out

- **The flick moves the sight.** Use where the sight was 130 ms before the finger lifted, or every hard throw drags the aim upwards.
- **Finger speed depends on screen size.** Divide by the board’s on-screen scale, or tablets throw harder than phones.
- **Pointer events arrive in bunches.** Use `getCoalescedEvents()` where it exists, and always read the time from the event itself.

### Drawing

SVG is enough: one board, up to three darts, one sight. Move darts and the board with transforms. A light tap from the phone’s motor on landing, and a heavier one for a treble, matters more than any animation.

### Tonight’s run

The date is the seed, so the landlords and offers match for everybody. The throws are yours. Mates’ scores need a small server table: name, date, matches won, darts used. Reuse the one from Undisclosed Fee if it’s already running.

## Access, sound, privacy and the store page

### Access

- **Tap to throw** swaps the flick for a moving bar. Stop it in the green for good weight. It scores the same and counts the same.
- **Flick strength** scales what counts as good weight, for short or stiff thumbs. Set it from the three warm-up throws.
- Arrow keys move the sight, and Space throws in tap mode.
- **Say the score** reads out each dart: “Treble 20. 60. 143 to get.”
- Red and green beds get an optional line pattern, because that’s the commonest colour mix-up.
- With less movement turned on, darts appear in the board without flying.
- Dim Dot’s blackout is a fade, never a flash.

### Sound

The thud of a dart is the reward, so record a real one. Four versions, picked at random, stop it wearing thin. Under that, a pub that goes quiet when one dart can win it. Everything respects the silent switch.

### Privacy

No account to play. Tonight’s run asks for a first name only when you join a table. No tracking across apps. Seven anonymous counts, off until allowed: `run_started`, `match_lost` (which one, how far short), `mat_picked` (which, from what), `landlord_beaten`, `throw_mode`, `unlock_seen`, `unlock_bought`.

### Store page

| Field | Text |
| --- | --- |
| Name | Treble Top |
| Subtitle | Flick darts, break the rules |
| First line | Nine darts. One landlord who’s moved the board. |
| Pictures | 1 a fat treble with two darts in it, 2 pick a mat, 3 Spinning Norm, 4 the cabinet, 5 tonight’s table |
| Search words | darts, roguelite, roguelike, pub, flick, arcade, treble, dartboard |

Nobody’s shown drinking, and the pubs are only backdrops. Apple rates infrequent alcohol references 13+ and frequent ones 18+ ([rating guide](https://developer.apple.com/help/app-store-connect/reference/age-ratings)). Answer “infrequent” and keep pints out of the art.

“Treble top” is ordinary darts language, which makes it hard to own and easy to understand. Nobody’s checked trademarks yet.

## Tests

A test sets up one moment, does one thing, and complains if the answer’s wrong. The rules are plain functions, so most tests here are three lines long.

### How one works

```ts
describe('Spinning Norm', () => {
  it('moves every number one place clockwise after a dart', () => {
    // 1. Set up: a match against Norm, board not turned yet
    const run = runAgainst('norm')
    const match = newMatch(run)

    // 2. Do one thing: throw at the top of the board, twice
    const first = scoreDart(run, match, { x: 0, y: -130 })
    const second = scoreDart(run, match, { x: 0, y: -130 })

    // 3. Check: the same spot was 20, and now it's 5
    expect(first.number).toBe(20)
    expect(second.number).toBe(5)
  })
})
```

- `describe` names the situation. `it` says what should happen, in plain words.
- `scoreDart` takes a spot on the board, not a flick. That skips the random wander, so the test gives the same answer every time.
- `runAgainst` is a helper you write once. It keeps each test down to what it’s about.

Run `pnpm test --watch` and leave it open. To prove the test works, make Norm turn the board two places and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| All 82 scoring areas return the right points | Darts players will spot a wrong one in seconds |
| A dart 0.1 mm outside the treble ring is a single | Edges are where arguments start |
| A flick at 1.55 px/ms, dead straight, lands within 9 mm of the sight | This is the fairness promise |
| A tap or a sideways swipe costs nothing | Nobody should lose a dart by accident |
| Every mat does what its card says | 40 small tests, one per mat |
| Odd job and Low road together give the same answer whichever was picked first | Order comes from the rules, not the player |
| Copycat copying nothing does nothing | Easy to crash |
| Boomerang stops after two | Otherwise a match can last for ever |
| The same seed gives the same landlords and offers | Tonight’s run has to be the same for everyone |
| Closing the app mid-turn and reopening keeps darts, score and board | Phones ring |

### Checking the balance

`simulate.ts` plays 500 runs for each made-up player and prints the tables above. Before shipping any change to a mat or a target:

- a beginner wins match one in 85% to 95% of runs
- a regular picking at random wins 15% to 30% of runs
- no single mat adds more than twice what the middle one does

### Checking the real thing

One Playwright test: start a run, flick nine times with a recorded finger path, and see either a mat to pick or “Barred for the night”.

## Build order

The throw first, on a real phone, with nothing else on the screen. Each step has a finish line, and the next one waits until it’s crossed.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. The throw | Board, sight, flick, thud, buzz, on a real iPhone and a cheap Android | Ten people hit treble 20 more often in minute ten than in minute one |
| 2. One pub | The Anchor, targets, both landlords, ten mats, saving | People who lose press “Have another go” without being asked |
| 3. The whole run | Three pubs, 40 mats, six landlords | The simulator passes all three balance checks |
| 4. The cabinet | Finds, darts, run-over screen | Somebody changes how they play to chase a mat |
| 5. Tonight’s run | Date seed, table, share picture | Two phones get the same landlords and offers |
| 6. Comfort | Tap mode, flick strength, left-handed, spoken score, patterns | Someone who can’t flick finishes a pub |
| 7. The shop | Purchase, restore, store pages, privacy forms | A test purchase and a restore both work on iPhone and Android |
| 8. Closed test | Crash reports, older phones | 14 days with testers and no crash left open |
| 9. Launch |  | Live on both stores |

Step 1 is half built: the playable board has the flick, but no buzz and no recorded thud. Test it on a phone, because a mouse flick feels nothing like a thumb.

For step 8, a personal Google Play account opened after 13 November 2023 needs [at least 12 testers](https://support.google.com/googleplay/android-developer/answer/14151465) opted in for 14 days in a row.

## Still to decide, and how to start

### Decisions

- [ ] Should tonight’s run stay behind the £4.99, or be free to pull people back daily?
- [ ] Is “beer mat” clear enough outside Britain, or does the American store need “coaster”?
- [ ] Does Steam need its own throw, or is a mouse flick good enough?

### First prompt for Claude Code

Put this document in the repo as `docs/treble-top.md`, start in planning mode, and paste:

```
Read docs/treble-top.md. We're building Treble Top in this Capacitor monorepo.

Build step 1 only: the throw.
- Design: https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko (page "Treble Top", boards tt-02, tt-03 and tt-13)
- Tested rules: in that artifact, read project/tt-00-play.dc.html. Everything above
  "class Component" is plain JavaScript. Port readFlick, land and hitAt to TypeScript in
  apps/treble-top/src/rules, keeping every number the same.

Write the board and flick tests from the Tests section first and show me them failing.
Then make them pass. Then build one screen: board, sight, throw, the "Good weight" line,
haptics on landing. No score, no run, no menus.

Before you write code, tell me which existing packages you'll reuse and what you'd change
in the plan.
```

If your coding tool can’t open the design link, download the canvas and put the files in `docs/design/`.
