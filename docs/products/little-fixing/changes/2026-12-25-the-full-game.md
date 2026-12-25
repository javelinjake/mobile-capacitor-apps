# The full game: the 3D printer of the village

Status: proposed
Size: large
Priority: 1
Summary: The whole plan. A year in the village, printing you play, a house to finish, side quests, filament to order, and three more villages down the line.

Asked for on 25 December 2026, after the [review](../research/2026-12-25-direction-review.md). This page is the map. Each step has its own page with the rules, the numbers and the lists, ready to build.

## The game in one line

You are the 3D printer of the village. Four seasons, four villages, and everything in them is missing a small part.

## What stays exactly as it is

- **The start.** The gate handle, the printer feet, the shelf pegs and the shower bracket play the way they do now: ask, measure, pick a plastic, print, fit. No new step is added to any of the four. The owner: "I think the start is great, having to fix the gate and the things around your house are fun and cool."
- **The story**, its words and its ending.
- **Nothing to fail.** No game over, no lost jobs, no countdown on a job.
- **The look, the handheld, both ways up, no signal needed.**
- **The rules for building it**: rules in `core` with no Phaser or React, a test for every rule, one fixed look for the player, nothing from Nintendo.

## The test everything has to pass

A thing goes in only if it does one of these. It keeps the game about 3D printing.

1. It **is** printing: fit, first layer, which way up, filling the plate.
2. It **feeds** the printer: buying filament, ordering it, finding plastic to melt down.
3. It **uses** something you printed.

## The shape of it

| | Now | The full game |
| --- | --- | --- |
| Length | about 26 days | a year of 56 days, four seasons of 14 |
| Things to mend or make | 60 | 120: the same 60, 8 more for your house, 19 side quests, 33 in three new villages |
| What a print asks of you | one plastic out of five | six skills, learnt one at a time |
| Small games | the callipers | 13: six are printing itself, four are out and about, three are for the big days |
| Online orders | about 385, one at a time, no choices | about 90 boxes, each a small packing puzzle |
| Filament | from Pat or Dov | from a shop today, or online for tomorrow morning |
| Finishing things | the 60 hooks | sets, each with a reward: your house, 7 places, 3 villages, 20 people |
| Places | 23 rooms | 32 rooms |

### A day

Up at seven. Open whatever came on the step. Look at the calendar and the notice board. Then choose: a repair, a side quest, a box for the van at five, the beach, a day trip on the train. Evening is the stall, the market or a big day. Last thing, fill the plates for the night.

### A year

| Season | Days | The story | New to learn | Big day |
| --- | --- | --- | --- | --- |
| Spring | 1 to 14 | Home, the high street, the harbour, the allotments | First layer, the fit, filling the plate | Mending Morning, day 6 |
| Summer | 15 to 28 | The pier, the station, **Much Rattling** | Which way up, no hole to measure | The Regatta, day 27 |
| Autumn | 29 to 42 | The works, the observatory, **Nether Creak** | Things that move | The Lantern Walk, day 41 |
| Winter | 43 to 56 | The lighthouse, the ending, **Great Wobbling** | All of it together | The Longest Night, day 55 |

The light comes back on in the dark half of the year. Tried in the simulator with the earliest days in step 2: places open on days 3, 7, 13, 20, 27, 34 and 43, and the 60 repairs fall 28, 17, 10 and 5 to a season. Everything new is weighted to fill the later ones.

## The steps

Build them in this order. Each one leaves a whole game that can be played and released.

| Step | What | Size | Needs |
| --- | --- | --- | --- |
| 1 | [Room round the buttons](2026-12-25-step-01-room-round-the-buttons.md) | small | |
| 2 | [The year](2026-12-25-step-02-the-year.md): seasons, who asks when, the calendar | medium | |
| 3 | [The bench](2026-12-25-step-03-the-bench.md): the first layer, the fit, neat jobs, mistakes you can see | large | 2 |
| 4 | [Filament and boxes](2026-12-25-step-04-filament-and-boxes.md): ordering online, filling the plate | large | 3 |
| 5 | [Three more skills](2026-12-25-step-05-three-more-skills.md): which way up, no hole to measure, things that move | large | 3 |
| 6 | [The house, sets and side quests](2026-12-25-step-06-house-sets-and-side-quests.md) | large | 4, 5 |
| 7 | [Out and about](2026-12-25-step-07-out-and-about.md): the beach, taking things apart, the pier's games, the stall | large | 6 |
| 8 | [Three villages](2026-12-25-step-08-three-villages.md) down the train line | large | 5, 6 |
| 9 | [Seasons and big days](2026-12-25-step-09-seasons-and-big-days.md) | large | 2, 5 |
| 10 | [Finishing](2026-12-25-step-10-finishing.md): balance, access, sound, checks, notes for the stores | medium | all |

Play it on a phone after steps 1, 3, 6 and 8. **Step 3 is the one that matters**: if the harbour does not feel different from the high street, change the skill before building the next one.

## How it stays fresh

These are rules, and the simulator or a test checks each one.

1. **No job uses more than two skills**, and 18 of the 60 repairs use none, so a quick one is never far off.
2. **Never the same thing three times running.** When three or more jobs are open, they are not all the same skill.
3. **You get good at things.** After 4 neat jobs in a skill the right answer is easier to see. After 8 there is a "The usual way" button that does it for you, neatly, in one press.
4. **Something new to do on nine days out of ten**, up to the ending. Never two empty days running.
5. **Most side quests have two good answers**, and the village shows which you chose.
6. **Every place gives you something that changes how you play**, not only money.
7. **You can always skip ahead.** With nothing to do, the bed offers to sleep in until there is.

## Where the numbers live

As now: every number in `village.json` or a file beside it, none in code. `village.json` is already 1,833 lines, so each new list gets its own file: `quests.json`, `villages.json`, `sets.json`, `boxes.json`.

New shapes, added a step at a time:

```ts
type SkillId = 'layer' | 'fit' | 'plate' | 'way' | 'shape' | 'gears'
type FinishId = 'silk' | 'wood' | 'glow' | 'beach'

interface Part {               // new fields, all optional
  from?: number                // the earliest day it can be asked for or found
  skills?: SkillId[]           // two at most
  fit?: 'stays' | 'slides' | 'turns'
  block?: [number, number, number]   // squares on a plate, lying flat. None on a big part
  way?: { pull: Axis, props: Axis }  // 'length' | 'width' | 'height'
  shape?: string               // a drawing in shapes.ts
  gears?: string               // a board in gears.ts
}

interface Save {               // new fields
  skills: Partial<Record<SkillId, number>>                  // neat jobs so far. Not there: not learnt yet
  choices: Record<string, { room?: number, way?: Axis }>    // decided for a job, not printed yet
  deliveries: { what: string, count: number, day: number }[]
  finishes: Partial<Record<FinishId, number>>               // prints left of each
  quests: Record<string, { step: number, day: number, answer?: string }>
  presents: Partial<Record<Who, string>>
  sets: string[]                                            // rewards already given
  designs: string[]                                         // extra things you can print
  finds: Record<string, number>
  shelfAtHome: (string | null)[]
  stamps: number                                            // on Pat's card
  bigDays: Record<string, { year: number, place?: number }>
  lantern?: string                                          // the picture you drew
}
```

A field that is missing is filled in by `decodeSave`, so adding one needs no new version. **Step 4 changes the shape of an order, so it raises `SAVE_VERSION` to 2** and writes the upgrade. A village somebody has already started carries on: its day decides its season, and nothing mended comes undone.

## Rules for whoever builds it

- `session.ts` is at 496 lines of a possible 500. Step 2 splits it before adding anything: what happens at doors, what happens in the morning, and the pages.
- Every small game is a rule file in `core/src/bench/` or `core/src/games/` (state in, state out, the dice passed in) and a page in `app/src/pages/`. The page draws and listens. It never decides.
- Every small game works with a thumb, a keyboard and a screen reader, and has a way with no timing in it.
- Every new rule has a test with the three parts marked, and the hand-over explains each in a sentence.
- Every step adds its kinds of job to `simulate`, `check` and the two robots that play the whole game (`playthrough.spec.ts`, `exploring.spec.ts`). A step is not done until a robot finishes the game with it in.
- Every step brings a changeset, and moves its own page here to `archive/` when it is built.

## What the owner can still change

Built as written unless told otherwise.

- **A year of 56 days.** The story ends in winter, on about day 47, and the rest of the year is yours.
- **Three new villages.** Each stands alone, so one can be dropped or added.
- **Fewer printers.** The most you can own goes from 24 to 8, because a printer now makes a plate of things and not one.
- **The one ticket covers everything**, the new villages included. What is free stays the house and the high street, which now have the first layer, two of the house jobs, two side quests, the notice board and Mending Morning in them.

## What has been tried, and what has not

| Tried | How |
| --- | --- |
| The year, with today's 60 repairs | 12 simulated games for each of three kinds of player. All finished |
| Boxes are worth packing | A script on the real things, 25 boxes for each plastic |
| The 12 gear boards | A script solved every one |
| Near misses beside the buttons | In a browser, at four screen sizes |

Not tried: whether any of it is fun, how the new jobs balance with the old, how long a year takes a real person, and anything on a phone. The first two are what steps 3 and 10 are for.

## Not part of this

Battles, creatures, energy, adverts, a second currency, accounts, playing with other people, designing your own parts, a character editor, romance.

## Done when

All ten steps are in `archive/`, every target in step 10 holds, and both robots play from the first morning to the end of the first year with all 120 done.
