# That’ll Do: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's
> design canvas.

You’re the sheepdog. Steer with one thumb, keep the flock together, and watch ten sheep grow to hundreds. This is everything needed to build version one.

## The game on one page

You run the dog and the sheep do the rest. Get behind them, keep them together, and put them through the gate before dusk. Every sheep you bring home comes with you to the next field.

| Part | Decision |
| --- | --- |
| Player | Anyone. One thumb, no words needed, short fields. |
| One field | 30 seconds to three minutes |
| You steer | The dog, by dragging anywhere on the screen |
| Winning | Get the flock through the gate. Strays are lost for good. |
| Why come back | Your own flock, which starts at ten and can reach 300, and a weekly trial against mates |
| Price | Free. £2.99 removes the only kind of advert. Dogs with different coats for £1.99. |
| Platforms | iPhone, iPad and Android |
| Built with | TypeScript and a canvas in the existing Capacitor monorepo |

**In version one:** 30 fields, three kinds of sheep, one dog with six coats, a weekly trial, English only.

**Not in version one:** two dogs at once, whistle commands, a farm to build, wolves, weather that changes how sheep move.

The first idea was a thousand sheep. In testing, one dog hadn’t got a single one home after ten minutes, so the biggest field is 300. It still looks like a lot.

## Rules

### The dog

- Drag anywhere to run. The further you drag, up to 46 units, the faster it goes. Let go and it stops.
- It takes a moment to turn, like a real dog. That’s what makes a wide swing better than a straight dash.
- It can’t go through walls or hedges, and it stays on your side of the gate.

### The sheep

- Sheep move away from the dog once it’s within about 90 units, and scatter if it’s closer than 40.
- They’d rather be together. A sheep on its own walks back towards the rest.
- Fright passes from sheep to sheep, fading a little each time. That’s why pushing the back of a big flock moves the front.
- Moving sheep head for an open gate once they can see it.
- They keep off the hedges, so the dog can always get behind them.

| Kind | How it behaves | How it looks |
| --- | --- | --- |
| Ewe | As above | White |
| Lamb | A fifth quicker, a little more nervous, and nobody follows it | Small and cream |
| Ram | Lets the dog get much closer, a bit slower, and six times more likely to be followed | Big, grey-brown, horns |

### Finishing a field

- Every sheep through the gate is safe, and can’t come back out.
- The field ends when they’re all home, when dusk falls, or when you press **That’ll do**.
- That’ll do appears once the first sheep’s home. Use it when chasing the last two isn’t worth it.
- Any sheep still out is gone from your flock.

### Stars

| Stars | What it takes |
| --- | --- |
| One | Nine in ten home |
| Two | All home |
| Three | All home in half the time you had |

Less than nine in ten and the field isn’t passed. You try again with the flock you arrived with.

### Growing the flock

Each new field adds its own sheep. A three-star field also brings a few lambs, one for every 40 sheep. Playing an old field again never costs you any.

## Screens

Thirteen boards and five playable fields are on the That’ll Do page of the design canvas. Each link opens that screen. The flocks on the boards come from the real simulation, stopped mid-run.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Five playable fields | Ten sheep up to 230 | The tested flock and drawing code. Port these first. |
| Home | Your flock’s size, next field | The sheep behind the title are your real count |
| How to run | Teach the drag | Goes away after two seconds of running |
| Keep your distance | The one thing to learn | Shown after the first time a flock scatters |
| New field | Name, one tip, go | Text stays below the field, never over the sheep |
| Through the gate | The main screen | Count, time, one line of help, That’ll do |
| All home | Win | Stars, time, new lambs |
| Three left out | Lose a few | Neighbour, again, or carry on |
| Fields | Progress | Later groups open with flock size |
| Weekly trial | Beat your mates | Borrowed sheep, three goes, 10 seconds a stray |
| Kennel | Pick a dog | Says plainly that they all run the same |
| No ads | One price, once | Reached from the neighbour’s button |
| Settings | Steering, no dusk, outlines |  |
| Colours, type and parts | The pieces | Colour values, sheep, dogs, three field sizes |

The logo and app icon are on the first set of boards.

## Content

Thirty fields in three groups of ten. Five are playable now. The rest are layouts of the same few pieces: groups, bushes, walls and gates.

| Group | Opens with | What’s new | Flock by the end |
| --- | --- | --- | --- |
| Lowland, 1 to 10 | Ten sheep | Gathering groups, bushes, lambs | About 100 |
| Hillside, 11 to 20 | Field 10 done | Rams, narrower gates, two gates in a row | About 200 |
| Fell, 21 to 30 | 200 sheep | Walls to steer round, bridges, a road with a car now and then | 300 |

### The five that are built

| Field | New sheep | Groups | Twist | Time |
| --- | --- | --- | --- | --- |
| Home Field | 10 | 1 | Learn to push | 1:00 |
| Three Corners | 20 | 3 | Gather first | 1:15 |
| Lambing | 30 | 3 | 18 lambs and two bushes | 1:30 |
| Two Rams | 50 | 4 | The rams won’t hurry | 2:00 |
| The Big Gather | 120 | 1 | All of them at once | 4:00 |

In the full game these spread out across the 30, with quieter fields between them.

### Setting the time

Let the robot dog play each field ten times. Give people at least three times its middle result, rounded up to the next 15 seconds. Watch three people play. If they never press That’ll do, it’s too easy.

### The weekly trial

Sixty borrowed sheep, the same field and the same starting places for everyone. Three goes, best one counts, ten seconds added for each stray. A new one starts every Monday.

### Dogs

| Dog | Coat | How you get it |
| --- | --- | --- |
| Bess | Black and white | Yours from the start |
| Rusty | Red-brown | Yours after field 5 |
| Mist | Blue merle | £1.99, or with No ads |
| Biscuit | Golden | £1.99 |
| Mop | Shaggy grey | £1.99 |
| Midnight | Dark blue | Win four trials |

### Losing a sheep, kindly

Strays are “left out overnight”, never hurt. The car on the road beeps and stops. Children will play this, and they’ll have named one of the sheep.

## The flock

A flock isn’t programmed as one thing. Each sheep follows five small rules about what’s near it, and the flock is what you see.

### The five rules

1. **Keep apart.** Push away from any sheep closer than 13.5 units.
2. **Stay together.** Drift towards the middle of the neighbours within 26 units, more strongly when frightened.
3. **Go where they’re going.** Match the neighbours’ speed and direction.
4. **Get away from the dog.** Gently from 92 units, hard from 40.
5. **Pass it on.** Take 94% of the neighbours’ average fright, so it ripples through and dies out.

Two more keep it playable: moving sheep are drawn to an open gate they can see, and they avoid the hedges. Without the first, big flocks jam against the wall. Without the second, strays get stuck in corners where no dog can reach.

### How long it takes

*(A chart in the document: “Two robot dogs, 160 fields in all, 24 December 2026”. Its numbers, the middle time in seconds to get every sheep home, ten goes at each size:)*

| Sheep | Quick dog | Slow dog |
| --- | --- | --- |
| 10 | 5 | 6 |
| 30 | 18 | 26 |
| 60 | 17 | 24 |
| 100 | 28 | 32 |
| 172 | 45 | 55 |
| 200 | 53 | 72 |
| 230 | 54 | 52 |
| 300 | 79 | 66 |

Every one of those 160 fields was finished with no sheep lost. The slow dog changes its mind four times less often than the quick one, which is closer to a person. Real players will take two or three times as long.

### Can a phone run it?

| Sheep | One step on a laptop |
| --- | --- |
| 100 | 0.13 ms |
| 300 | 0.14 ms |
| 600 | 0.33 ms |
| 1,000 | 0.62 ms |

There are 16 ms in a frame. Even a phone ten times slower uses a tenth of it on 300 sheep, so this doesn’t need compiled code. Drawing will cost more than thinking.

The trick is a grid of squares 26 units wide. Each sheep checks only its own square and the eight around it, instead of all 299 others.

### Big flocks, same screen

The field grows with the flock and the camera pulls back, so the gate, wall and dog stay in the same places on the screen. At 300 sheep the field is 1.8 times as wide and each sheep is about half the size. The dog also runs and frightens from further away, or it would feel feeble.

## Money

There’s one kind of advert, and the player always asks for it.

| Thing | Price | What it does |
| --- | --- | --- |
| The neighbour | One advert, or free once a day | Brings back the strays from the field you’ve just finished |
| No ads | £2.99 once | The neighbour goes out free after any field, and Mist moves in |
| A dog | £1.99 each | A different coat. Runs exactly the same. |

- No adverts between fields, on opening the app, or after a win.
- The neighbour only brings back what you lost. There’s no way to buy sheep, or the flock number stops meaning anything.
- No ads is offered the third time someone uses the neighbour, and from Settings.
- If no advert loads, the neighbour goes anyway.

Children will play this. If either store lists it as made for them, advert and tracking rules get much stricter. List it for everyone, keep the art plain rather than babyish, and ask for adverts suitable for all ages.

## How to build it

The flock is one plain function that moves every sheep on by a sixtieth of a second. The screen draws the result, and a robot dog can play the same field with no screen at all.

The tested code sits above `const FIELDS` in `project/td-00-play.dc.html` on the design canvas. Port it to TypeScript line for line before improving anything.

### Where it lives

```text
apps/thatll-do/
  src/flock/step.ts       stepFlock: the five rules, the gate, walls
  src/flock/field.ts      makeField, makeFlock
  src/flock/fields.ts     the 30 fields, as plain data
  src/draw/               ground (once), sheep (little pictures), dog
  src/screens/            one file per screen in the table above
  scripts/robot-dog.ts    plays every field ten times, prints the times
packages/ads/             shared with High Tide: consent, then adverts
packages/daily/           the weekly table, shared with One Lap
packages/game-kit/        shared: saving, buying, settings rows, seeded random
```

### Data

```ts
type FieldPlan = {
  name: string; tip: string; adds: number          // new sheep that join here
  lambs: number; rams: number; groups: 1 | 2 | 3 | 4
  seconds: number                                  // until dusk
  bushes: { x: number; y: number; r: number }[]    // 0 to 1 across the field
}

// one list per fact, not one object per sheep: quicker, and nothing to tidy up
type Flock = {
  count: number
  x: Float64Array; y: Float64Array; vx: Float64Array; vy: Float64Array
  fright: Float64Array; home: Uint8Array; kind: Uint8Array
  dog: { x: number; y: number; vx: number; vy: number }
}

type Save = { flock: number; stars: Record<number, 0 | 1 | 2 | 3>; dog: string; neighbourUsed: string | null }
```

### The heart of it

```ts
// for each sheep, after adding up its neighbours
fright[i] = Math.max(scared ? 1 : 0, averageFright * 0.94, fright[i] - 1.5 * dt)
const a = fright[i]

push.x += (middle.x - x[i]) * (1.6 + 3.9 * a)              // stay together, more when frightened
push.x += (averageSpeed.x - vx[i]) * (0.8 + 2.4 * a)       // go where they're going
if (scared) push.x += (away.x / distance) * howScared      // get away from the dog

vx[i] += (push.x - vx[i] * (3.2 - 1.7 * a)) * dt           // calm sheep stop sooner
```

The same again for `y`. Every number is in `FLOCK` at the top of the file, so tuning is one place.

### Drawing

- Draw the ground once, to a hidden canvas, and copy it each frame.
- Draw each kind of sheep once in 24 directions, small, with a thin grey-green edge. Stamp those. The edge is what stops 300 white sheep turning into one white blob.
- Sort by height on the screen before drawing, so nearer sheep overlap further ones.
- Turn a sheep’s picture slowly towards where it’s going, or they twitch.

### Steering

Put the drag’s centre wherever the finger lands. If the finger goes more than 46 units from it, pull the centre along behind. Then changing direction never needs a long swipe back.

### Same everywhere, for the trial

Starting places come from the week’s number. Because people steer differently, results only need to be fair, not identical, so ordinary maths is fine here. Send the server the time and the number lost. To check a suspicious one, ask for the steering list and replay it, the way One Lap does.

## Access, sound, privacy and the store page

### Access

- **No dusk** takes the clock away. You can still earn two stars.
- **Run to my finger** makes the dog go where you touch, for people who find dragging hard.
- Arrow keys and a games controller’s stick both work.
- **Outline the sheep** adds a dark edge, and the fear ring shows how close is too close.
- Time running out is shown by the clock turning red and the light going blue, and by an owl.
- Gate count, time left and strays read out on request. Herding itself needs sight, so don’t suggest otherwise on the store page.
- With less movement on, the camera jumps to its place instead of gliding, and sheep still move.

### Sound

Baas, placed left to right where the sheep are, so you can hear a stray. More fright, more baas. A soft patter that grows with the flock. The gate shuts with a clunk after the last one, and a shepherd says “That’ll do”. Record that line properly: it’s the name, the joke and the reward.

### Privacy

No account. A first name only for the weekly trial. The advert company may collect data if the player agrees, and the store forms have to say so. Google needs that consent in the UK and Europe before any advert ([how it works in Capacitor](https://capgo.app/blog/admob-gdpr-consent-capacitor/)). Seven anonymous counts, off until allowed: `field_started`, `field_done` (stars, lost), `thatll_do` (how many out), `neighbour_used`, `trial_done`, `buy_seen`, `buy_done`.

### Store page

| Field | Text |
| --- | --- |
| Name | That’ll Do |
| Subtitle | A sheepdog and 300 sheep |
| First line | Start with ten sheep. Try not to lose any. |
| Pictures | 1 a huge flock pouring through a gate, 2 keep your distance, 3 three left out, 4 the kennel, 5 the trial table |
| Search words | sheep, dog, herding, farm, sheepdog, flock, collie, relaxing |

“That’ll do” is what a shepherd says to call a dog off, and it’s well known from a famous film about a pig. The phrase is ordinary, but don’t use the film’s follow-up word, its name or anything that looks like it. Nobody’s checked trademarks.

Sheepdog World is on both stores, and a PC game called Come Bye is planned for 2027. The size of the flock is the difference, so it goes first in every picture.

## Tests

You can’t test “moves like a flock” with one number. You can test the things that are always true, and let a robot dog tell you if a field still works.

### How one works

```ts
describe('a sheep and the dog', () => {
  it('moves away when the dog comes near', () => {
    // 1. Set up: one sheep in the middle, the dog 50 units below it
    const field = openField()
    const flock = flockOf([{ x: 200, y: 300 }], { dog: { x: 200, y: 350 } })

    // 2. Do one thing: half a second, with the dog standing still
    for (let i = 0; i < 30; i++) stepFlock(flock, field, flock.dog, 1 / 60)

    // 3. Check: it's further up the field than it was
    expect(flock.y[0]).toBeLessThan(300)
  })
})
```

- `describe` names who’s involved. `it` says what should happen, in plain words.
- `flockOf` puts sheep exactly where you want them. Random starting places would make the test pass some days and fail others.
- `toBeLessThan` is loose on purpose. Checking for exactly 278.4 would break every time you tuned the game, and tell you nothing.
- Up the screen means a smaller `y`, which catches everyone out once.

To prove it works, move the dog to 200 units away and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Two sheep on the same spot move apart | Otherwise they stick for ever |
| A sheep never ends up inside a wall or a bush | Tunnelling through at speed is the classic bug |
| A sheep that’s home never comes back out | It’s been counted |
| Every sheep is in the field or home, never neither | The count has to add up |
| Pushing the back of a packed flock of 200 gets the front moving within three seconds | That’s rule five |
| A lone stray gets closer to the flock when the dog’s away | Stops hopeless last sheep |
| The dog can stand behind a sheep in every corner | Stops impossible ones |
| The checks still pass at 30 frames a second | Older phones |
| Losing three takes three from the save, once | Even if the app closes on that screen |
| The neighbour brings back exactly what was lost |  |

### Checking every field

`robot-dog.ts` plays each field ten times with the quick dog and the slow one. A field ships if both get every sheep home in all ten goes, inside half the time a player gets.

### Checking the real thing

One Playwright test: start field 1, hold the up arrow, press That’ll do as soon as it appears, and see the right number of sheep on Home.

## Build order

One field and 300 sheep first. If people smile when the flock pours through the gate, carry on.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. The flock | One field, 300 sheep, a dog, on a real cheap Android | It holds 60 frames a second, and eight of ten people smile |
| 2. Five fields | Flock carries over, stars, dusk, That’ll do | Someone goes back for a stray they didn’t need |
| 3. The robot dog | Plays all fields, prints times | It finds the times above, give or take a fifth |
| 4. Thirty fields | Bushes, walls, bridges, the road, saving | A new player reaches field 10 with no help |
| 5. Sound | Baas by position, patter, gate, the line | People play with the sound on |
| 6. The trial | Weekly field, three goes, table | A group plays two weeks running |
| 7. Money | Consent, the neighbour, No ads, dogs | No advert ever shows without being asked for |
| 8. Comfort | No dusk, finger steering, outlines, controller | Someone finishes the lowlands with no clock |
| 9. Closed test and launch | Crash reports, older phones | 14 days with testers and no crash left open |

Step 1 needs a real phone more than it needs new code. Open the playable fields on the cheapest Android you can borrow, and go straight to the fifth.

For step 9, a personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Still to decide, and how to start

### Decisions

1. Is losing sheep for good too harsh? Try it with children before deciding.
2. Drag to steer, or run to the finger, as the starting setting?
3. Is 300 enough of a crowd, or is a second dog worth building so 1,000 works?
4. £1.99 for a coat, or give all six dogs away as rewards?

### First prompt for Claude Code

Put this document in the repo as `docs/thatll-do.md`, start in planning mode, and paste:

```text
Read docs/thatll-do.md. We're building That'll Do in this Capacitor monorepo.

Build step 1 only: one field with 300 sheep.
- Design: https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko (page "That'll Do", boards td-04, td-05 and td-13)
- Tested code: in that artifact, read project/td-00-play.dc.html. Everything above
  "const FIELDS" is plain JavaScript: seeded random numbers and the flock. Port it to
  TypeScript in apps/thatll-do/src/flock with every number unchanged. The drawing code is
  in the Component class below it: sprite, ground and draw.

Write these three tests first and show me them failing: a sheep moves away from the dog,
two sheep on one spot move apart, and a sheep that's home stays home.

Then build the field on a canvas with drag steering and a frame counter in the corner.
No menus, no saving, no adverts. Tell me the frame rate on a real Android phone.
```

If your coding tool can’t open the design link, download the canvas and put the files in `docs/design/`.
