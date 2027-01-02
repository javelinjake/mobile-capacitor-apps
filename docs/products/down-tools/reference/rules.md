# The rules: how it works

The rules of digging, the crew, finds, Dave, time away and filling in, how long a hole takes a pretend player, and which file holds each number.

Everything is in `apps/down-tools/core` (`@ld/down-tools-core`): pure functions of the state, the numbers and an amount of
time. Every number is in `core/src/config.ts` and nowhere else. The app asks `core` for outcomes and draws them.

## The hole

- The hole goes down in layers ("courses"). Each is 24 pieces. The first are about 25 cm thick and every one is a little
  thicker than the last, so 699 of them reach 12,742 km. The Moon is 634 layers of harder ground.
- Breaking a piece takes work, and sells for money. Both grow with depth, and the money a touch faster, so the same crew
  never earns less for being further down. What sells is the same work whoever does it, so there is one number to make
  bigger: how fast everybody digs.
- He always digs, and so does everybody hired. `settle(state, balance, ms, 'here' | 'away')` digs any stretch of time in
  one go, layer by layer, and says what turned up.

## Tapping

- A tap digs a swing's worth where it lands, plus a share of a second of the crew once Elbow grease is bought, so tapping
  is still worth it late on. Now and then it brings up a big lump worth many taps.
- Each tap also fills the hurry bar. It has four gears: steady, ×1.5, ×2 and ×3, for everybody. It runs down by itself.

## Spending

| Tab | What is in it |
| --- | --- |
| Tools | What he digs with (ten of them, a new one every ten levels, cocktail stick to space drill), the bucket (what muck sells for), and Elbow grease |
| Crew | Ten, each a good deal stronger and dearer than the one before. Each doubles at 10, 25, 50 and every 25 after |
| Kit | 24 things bought once per hole |
| Shelf | 60 finds on nine shelves. Each find has four stars for finding it more than once. Stars raise what muck sells for, and a full shelf makes everybody faster |
| New hole | Fill it in for know-how: 5% faster digging for each, for good. Know-how also buys eight lasting skills, and spending it does not slow anybody down |

## Dave

He is always a bit further down. Dig past him for a bonus, and he goes off to dig a bit more. He cannot win and never takes
anything.

## Time away

The crew dig at half speed for up to eight hours. Two skills make that faster, and up to sixteen hours longer. The clock is
`@ld/game`'s idle clock: time is paid once, a clock set back pays nothing, and what was earned waits in a report until it
has been read.

## How long it takes

`pnpm --filter @ld/down-tools-core pacing` plays the game with a pretend player: an hour to begin with, then five visits a
day of eight minutes with three hours between them, three taps a second, buying whatever pays back soonest. It leaves out
the nights, so a real player is a little quicker.

| When | What |
| --- | --- |
| 20 seconds | The mole |
| 1 minute | The sausage dogs |
| 4 minutes | 33 metres down, into the Underground |
| 17 minutes | 320 metres, eight of the crew hired |
| 30 minutes | 770 metres. Fills it in for the first time |
| 41 minutes | The deepest hole ever dug (12,262 m), in the second hole, with all ten hired |
| 51 minutes | 55 km. Fills that one in too |
| Day 4 | The middle of the Earth |
| Day 11 | Out of the other side, on the eleventh hole |
| After | The Moon, which takes a good deal longer |

`core/tests/pacing.spec.ts` plays the opening and fails if it ever stalls.

## The numbers, by file

| What | Where |
| --- | --- |
| Every number | `core/src/config.ts` |
| Which find is in which layer | `core/src/finds.ts`: drawn from the save's seed, the hole and the layer, so what is on show in the ground is what comes out |
| Places and how deep they are | `core/src/places.ts` |
| The ground: names, colours and how deep | `app/src/lib/scene/strata.ts` |
| Every word | `app/src/lib/words/` |
