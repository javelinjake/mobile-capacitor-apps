# High Tide: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's
> design canvas.

Ten scoops of sand and one tide. Shape the beach, let go, and see whether the castle’s still there. This is everything needed to build version one.

## The game on one page

Each beach gives you ten scoops of sand. Pile walls, dig channels, then press one button and watch the tide decide.

| Part | Decision |
| --- | --- |
| Player | People who like a puzzle they can lose funnily, and retry in five seconds |
| One beach | A minute of planning, then 13 to 18 seconds of tide |
| You control | Where each scoop goes, and whether it digs or piles |
| You can’t control | The water, once it’s coming |
| Winning | Any part of the castle left standing |
| Doing it well | Half the castle left, in as few scoops as possible |
| Why come back | Stars, a daily beach, and near misses worth sending to someone |
| Price | Free with adverts between beaches. £3.99 removes them and adds 40 beaches. |
| Platforms | iPhone, iPad and Android |
| Built with | TypeScript and a canvas in the existing Capacitor monorepo |

**In version one:** 40 beaches in four groups, a daily beach with a mates’ table, stars, a six-second clip to share, English only.

**Not in version one:** crabs, turrets, boats, 3D, a beach editor, building castles of your own.

## Rules

### Scoops

- One drag is one scoop. It’s as long as you drag it, up to 70 units, about a fifth of the beach.
- **Pile** makes a wall. **Dig** makes a channel. You can switch as often as you like.
- A tap makes a round lump or hole, and still costs a scoop.
- Digging through a wall takes it away. Piling on a channel fills it in.
- Nothing can be built on rock, on the castle, or in the sea.
- Undo as much as you want before the tide. There’s no undo after.

### The tide

- Waves come in one after another, each bigger than the last. The count is on the screen: “Wave 3 of 5”.
- Water runs downhill, pools behind walls, spills round ends and fills channels.
- Moving water wears walls down, and standing against them softens them. A wall that holds wave three may not hold wave five.
- Water that reaches either side or the back of the beach drains away. A channel that leads there takes the water with it.
- The castle loses strength while water’s on it. Its towers fall at 80%, 60%, 40% and 20%, and the keep at 12%.

### Stars

| Stars | What it takes |
| --- | --- |
| One | Any of the castle left |
| Two | Half of it left |
| Three | Half of it left, in the beach’s best number of scoops or fewer |

### Losing

The castle goes flat and the flag leans over. “Tweak it” is the big button, and it puts your digging back exactly as it was. Starting from nothing is the small one.

### The daily beach

One beach a day, the same for everyone, with as many goes as you like. Fewest scoops wins, and the driest castle settles a tie.

## Screens

Twelve boards and five playable beaches are on the High Tide page of the design canvas. Each link opens that screen. The water on the boards isn’t drawn by hand: it’s the real simulation, stopped mid-wave.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Five playable beaches | Dig, pile, tide, stars | The tested water and drawing code. Port these first. |
| Home | Next beach, today’s beach | The beach behind the title is your current one |
| First beach | Teach one drag | The dotted ring shows how long a scoop can be |
| Planning | The main screen | Pile or Dig, scoops left, Undo, Let the tide in |
| The tide | Watch | Wave count and how much is standing |
| Still standing | Win, and want to do it better | Stars, “Try in three”, share |
| Washed away | Lose, and go again in one tap | Say which wave, and which side let go |
| All beaches | Progress | Groups open with stars, not money |
| Today’s beach | One shared puzzle | Table sorted by scoops, then strength |
| Share the clip | Send a win or a disaster | Six seconds, with the link to the same beach |
| No ads and forty more | One price, once | “Carry on with ads” is just as easy to find |
| Settings | Speed, outlines, tapping |  |
| Colours, type and parts | The pieces | Colour values, castle states, one beach through a tide |

The logo and app icon are on the first set of boards.

## Content

Forty beaches in four groups of ten. Five are built and tuned. The other 35 need making, and each one should teach or twist a single idea.

### The four groups

| Group | Opens at | New idea | Waves |
| --- | --- | --- | --- |
| Paddling | Start | Walls: where, how wide, how close | 3 or 4, gentle |
| Channels | 15 stars | Sending water off the sides instead of stopping it | 4 or 5 |
| Rocks | 40 stars | Building off things that never wear down | 5 |
| Storms | 60 stars | Waves from one side, double waves, two castles | 5 or 6, big |

### The first ten

| Beach | What it teaches |
| --- | --- |
| 1 First Paddle | One wall in the way is enough |
| 2 Wide Berth | A short wall lets water round the ends |
| 3 Too Close | A wall right against the castle leaks |
| 4 Double Up | Two thin lines beat one |
| 5 The Funnel | The ground itself can point water at you |
| 6 Off to the Left | Lean a wall and the water slides along it |
| 7 The Gully | Close the gap and look after the middle |
| 8 Puddle | Water left behind still does damage |
| 9 Five Scoops | Fewer scoops than you’d like |
| 10 Spring Tide | Everything so far, with one more wave |

### Making a beach

1. Set the slope, dips, rocks and waves in the beach file.
2. Run the solver. It tries hundreds of layouts and reports the fewest scoops that save any castle, and half of it.
3. Set the three-star number to the second figure.
4. Watch three people play it. If nobody gets one star in five tries, lower the last wave.

The daily beach comes from the same solver. Make a hundred ahead of time and look at each one before it goes in.

## The water

Water has to behave the same way every time, or losing feels like luck. The same digging was run twice on 30 layouts, and every square of water matched.

### How it moves

The beach is a grid, 39 squares across and 62 down. Each square knows three things: how high the ground is, how much sand has been added or dug, and how deep the water is.

Sixty times a second:

1. The sea rises or falls at the top edge, following the current wave.
2. Water flows from each square to its lower neighbours. It keeps some of its speed, so a wave runs up the slope before it drains back.
3. No square can give away more water than it has.
4. Sand that water’s touching wears down, faster where the water’s moving.
5. Water at the sides and back drains away.
6. The castle loses strength for each of its squares that’s wet.

One step takes about a twentieth of a millisecond on a laptop, so an old phone has plenty of room.

### What it takes to win

The dashed line is two stars. Every beach can be saved in fewer than ten scoops, and each one needs a different number, which is what makes the limit interesting.

### What a person might try

| Layout | First Paddle | The Gully | Three Rocks | Side Swell | Big Friday |
| --- | --- | --- | --- | --- | --- |
| Nothing | Gone | Gone | Gone | Gone | Gone |
| One wall | 65% | 8% | Gone | Gone | Gone |
| Three walls in a row | 91% | 42% | 27% | 21% | Gone |
| A horseshoe of five | 99% | 44% | Gone | 4% | Gone |
| Ten in two rows | 100% | 51% | Gone | 20% | Gone |

That’s the shape you want. The obvious wall works once, and after that throwing sand at it doesn’t. Big Friday can’t be beaten by a tidy layout at all, only by a clever one.

### The numbers to tune

| Setting | Value |
| --- | --- |
| Wall height, channel depth | 1.15 and 1.0 |
| Scoop width, longest scoop | About 40 and 70 units |
| Time between waves | 2.5 seconds, with 1 second of push |
| Speed kept each step | 0.991 |
| Wear from moving water, from standing water | 0.13 and 0.16 a second |
| Wave heights | 1.1 to 2.55 on First Paddle, 1.5 to 3.5 on Big Friday |

Change waves first. Changing how water flows changes every beach at once.

## Money

Free with a few adverts, or £3.99 once to be rid of them and double the beaches.

| Free | £3.99 once |
| --- | --- |
| All 40 beaches | 40 more, in two new groups: Night tides and River mouths |
| The daily beach | Every past daily beach |
| A short advert after every fourth beach you beat | No adverts at all |

- No advert in the first ten beaches, after a loss, between tries, or on the daily beach. Losing quickly and going again is the game, so nothing may sit in the way of it.
- Skipping a beach you’re stuck on is free after five tries.
- No scoops for sale. The limit is the puzzle.
- The buy screen sits behind “Forty more” on the beach list, and a small “No ads” link after each advert.
- Money from adverts at this rate is small. Treat it as a reason to pay £3.99, and don’t be tempted to add more.

## How to build it

The water is one plain function: give it a beach, get back the same beach a sixtieth of a second later. The screen draws whatever it’s given, and the solver runs the same function with no screen.

The tested code sits above `const PAR` in `project/hi-00-play.dc.html` on the design canvas. Port it to TypeScript line for line before improving anything.

### Where it lives

```text
apps/high-tide/
  src/tide/water.ts       startTide, stepTide, runTide
  src/tide/sand.ts        shape: turns scoops into walls and channels
  src/tide/beaches.ts     the 40 beaches, as plain data
  src/draw/               water and sand to pixels, castle, rocks
  src/screens/            one file per screen in the table above
  scripts/solve.ts        finds the fewest scoops for a beach
  scripts/make-daily.ts   makes and solves daily beaches
packages/ads/             shared with That'll Do: consent, then adverts
packages/game-kit/        shared: saving, buying, share pictures, settings rows, seeded random
```

### Data

```ts
type Scoop = { dig: boolean; x1: number; y1: number; x2: number; y2: number }

type Beach = {
  name: string
  slope: number                                   // height gained per square, 0.035 is usual
  castle: { x: number; y: number; r: number }
  waves: number[]                                 // how high each one pushes, in order
  lumps?: { x: number; y: number; r: number; h: number }[]   // dips are negative
  rocks?: { x: number; y: number; r: number }[]
  lean?: number                                   // 0.45 makes the right side bigger
  best: number                                    // scoops for the third star, from the solver
}
```

Save only the scoops. The whole tide can be played again from them, which is how clips and mates’ results stay tiny.

### The heart of it

```ts
// one square giving water to the square on its right
const here = ground[i] + sand[i] + water[i]
const there = ground[j] + sand[j] + water[j]
flow[i] = flow[i] * 0.991 + (here - there) * PULL     // keep most of the speed, add the slope
if (flow[i] > 0 && water[i] <= 0) flow[i] = 0         // nothing to give
```

Do that for every square, right and down. Then share out what’s leaving any square that’s promised more than it has, and only then move the water. Moving as you go makes the tide lean to one side.

### Keeping it the same everywhere

- Use only plain sums, square root, smallest and largest. No `Math.sin`.
- Always step 60 times a second of game time, however fast the screen draws.
- “Faster tides” runs two steps for each one. It never makes a step bigger.

### Drawing

Work out colours at two-thirds size on a small canvas, then scale up. Pick the colour from the water’s depth: thin, shallow, middle, deep, with a white edge where it’s thinnest. Draw rocks and the castle on top as shapes, so they stay sharp.

### The solver

Start with no scoops. Add the best of 25 random ones, then nudge ends about for a few hundred tries, keeping any change that’s no worse. Repeat with one more scoop. It took a couple of minutes a beach in the prototype, which is fine for a script you run once.

### The clip

Replay the tide from the scoops onto a hidden canvas at double speed, and record that with `MediaRecorder` where the phone supports it. Check early on an iPhone inside Capacitor. If it won’t record, send three pictures instead, as on the share screen.

### Adverts

Google needs consent before showing adverts to people in the UK and Europe, and on an iPhone that question should come before Apple’s tracking one ([how that works in Capacitor](https://capgo.app/blog/admob-gdpr-consent-capacitor/)). Put it all in `packages/ads`, so the game only ever calls `maybeShowAd('after-beach')`.

## Access, sound, privacy and the store page

### Access

- **Tap instead of drag:** tap where a scoop starts, then where it ends.
- On a keyboard: arrows move a spade, Space starts and ends a scoop, P and D swap, T brings the tide.
- **Outline the walls** adds dark edges, because sand on sand is low contrast.
- Water, wet sand and channels differ in lightness as well as colour, so they still read in greyscale.
- Nothing’s timed until you press the button. Plan for an hour if you like.
- After each wave, a screen reader hears “Wave three. 85% standing. Water on the right.”
- With less movement on, the tide plays as a still picture for each wave.

### Sound

Real waves, louder as they grow. A soft pat for piling, a scrape for digging, and a wet slump when a wall goes. The castle falling is quiet, almost polite, which is funnier than a crash. Everything respects the silent switch.

### Privacy

No account to play. A first name only if you join the daily table. The advert company may collect data if the player agrees, and the store’s privacy form has to say so. Seven anonymous counts, off until allowed: `beach_started`, `tide_started` (scoops used), `beach_lost` (which wave), `beach_won` (stars), `clip_shared`, `buy_seen`, `buy_done`.

### Store page

| Field | Text |
| --- | --- |
| Name | High Tide |
| Subtitle | Ten scoops. One castle. |
| First line | You’ve got ten scoops of sand, and the sea’s coming in. |
| Pictures | 1 the wave about to hit, 2 a plan with channels, 3 washed away, 4 the beach list, 5 today’s table |
| Search words | sand, tide, puzzle, water, physics, castle, beach, dig |

Protect the Sandcastle and Sandcastle Siege already pit walls against the sea. The scoop limit is what’s different here, so it goes in the subtitle.

“High Tide” is a common phrase, and other apps and a lot of songs use it. Nobody’s checked trademarks. “Ten Scoops” is a good spare name.

## Tests

Water is awkward to test by eye and easy to test by rule. Check what must always be true, not what it looks like.

### How one works

```ts
describe('water on a flat, closed beach', () => {
  it('never appears or disappears', () => {
    // 1. Set up: a flat box with a bucket of water in one corner
    const beach = flatBox({ drains: false, soaks: false })
    pour(beach, { x: 3, y: 3, amount: 10 })

    // 2. Do one thing: let it slosh about for ten seconds
    for (let i = 0; i < 600; i++) stepTide(beach)

    // 3. Check: there are still ten buckets' worth, spread out
    expect(totalWater(beach)).toBeCloseTo(10, 6)
  })
})
```

- `describe` names the situation. `it` says what must be true.
- `flatBox` turns off drains and soaking, so nothing should be able to leave. That makes the right answer obvious.
- `toBeCloseTo(10, 6)` allows for tiny rounding. Water leaking away is the commonest bug in this kind of code, and it shows up here in seconds.

To prove it works, delete the line that stops a square giving away more than it has, and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| The same scoops give the same result, twice | Everything rests on it |
| Safari, Chrome and Node agree to the last digit | The daily table compares phones |
| Still water on a flat beach stays still | Catches a lean to one side |
| A beach that’s the same left and right floods the same left and right | So does this |
| 30 and 120 frame screens end with the same castle | Better phones mustn’t get a better tide |
| A wall never grows, and never goes below the sand |  |
| No scoop changes rock or castle |  |
| Undo ten times gives back the untouched beach |  |
| Every beach’s solution still saves half the castle | Stops a small change to the water breaking 40 beaches |
| Doing nothing loses every beach | A beach that saves itself is a bug |

The second-to-last one is the most useful test in the game. Save each solution next to its beach, and run them all on every change.

### Checking the real thing

One Playwright test: open beach 1, drag one wall, start the tide at double speed, and see three stars.

## Build order

Five beaches on a web page answer the only question that matters: do people send each other their disasters?

| Step | Build | Finished when |
| --- | --- | --- |
| 1. Five beaches | The water, sand, drawing, one screen, on a link | 20 people play it, and five send somebody a result without being asked |
| 2. The solver | `solve.ts`, saved solutions, the solution test | It finds the known answers for all five beaches |
| 3. The first group | Ten beaches, stars, saving, first-beach teaching | A new player gets to beach 10 with no help |
| 4. All forty | Three more groups, each beach watched by three people | No beach stops more than a third of players |
| 5. The clip | Recording, share screen, link to the same beach | It plays in WhatsApp on iPhone and Android |
| 6. The daily | Maker, solver, table, a hundred days ready | Two phones get the same beach and agree on the result |
| 7. Comfort | Outlines, tap mode, keyboard, spoken waves | Someone finishes a beach without dragging |
| 8. Money | Consent, adverts, purchase, restore, 40 more beaches | Buying removes every advert at once, and a restore works |
| 9. Closed test and launch | Crash reports, older phones | 14 days with testers and no crash left open |

Step 1 is nearly done: the five playable beaches use the real water. They need a page of their own and a share button.

For step 9, a personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Still to decide, and how to start

### Decisions

- Adverts at all? A £3.99 game with ten free beaches would be calmer, and may earn as much.
- Is the name free, or is it “Ten Scoops”?
- Should players see the best number of scoops before they’ve won, or only after?
- Is a scoop limit of ten right for every beach, or should storms allow twelve?

### First prompt for Claude Code

Put this document in the repo as `docs/high-tide.md`, start in planning mode, and paste:

```text
Read docs/high-tide.md. We're building High Tide in this Capacitor monorepo.

Build step 1 only: five beaches on a web page.
- Design: the design canvas (page "High Tide", boards hi-03, hi-04, hi-05, hi-06 and hi-12)
- Tested code: in that artifact, read project/hi-00-play.dc.html. Everything above
  "const PAR" is plain JavaScript: the water, the sand and five beaches. Port it to
  TypeScript in apps/high-tide/src/tide with every number unchanged.

Write the "never appears or disappears" and "same scoops, same result" tests first and show
me them failing. Then make them pass. Then build the planning, tide, won and lost screens.
No adverts, no daily, no menus.

Tell me how long one step takes on a four-year-old Android before you add anything else.
```

If your coding tool can’t open the design link, download the canvas and put the files in `docs/design/`.
