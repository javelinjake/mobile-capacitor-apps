# The tour: three years after the House cup

Summary: The rules of the 36 houses, their races, jobs, cogs and gadgets, how long the tour takes three pretend players, and which file holds each number.

## The loop

Winning any medal in the House cup finishes [the season](season.md) and opens the tour: 36 houses, twelve to a year. A
house is about a month's play. The big button above the turbo bar still shows the one next step: a race, a room to save
for, or the next house.

Each house has:

- **Six rooms** out of eighteen: the season's twelve and six that are only on tour (bathroom, playroom, utility room,
  cellar, shed, roof terrace). Each house draws them in its own colours.
- **Five races in each room**, thirty in all: a sprint, a slalom, one on what is spilt all over the house, a rush hour and
  a relay. Each has to be won with some medal before the next one opens. The last race in a room opens the next room, and
  the last in the house wins it.
- **House rules**: what is odd about how it pays (taps ×3, cheap motors, twice the crew…). The first house has none, the
  third year's have two each.
- **A driver to beat**, in Dot's place. Marlow and Pip never miss a race. The last house is Dot's own.

## Moving on

Coins, parts and all but one car stay behind. The season's medals and perks, looks, gadgets, cogs and blueprints come
along, and the laps run become blueprints as they do on moving day. The golds in a house are counted when the team leaves it,
and it cannot be gone back to; the question before leaving says how many are left. Houses are priced for the blueprints a team
will have by then, so none goes by faster than the last.

After house 36 the tour goes round again, with later numbers (house 37 is Number 12 again).

The season's own races stay open all the way, run at home, for the medals alone: golds there still win car bodies.

## Gadgets, cogs and jobs

The code calls gadgets race parts (`parts`). Players see "gadgets", because motors and sponsors are already "parts".

- **Gadgets**: 36, one for leaving each place from home to house 35. Each makes one thing quicker (bends, climbs, the wet,
  battery changes…), and has five levels. One fits on the car at first, two from house 5, three from house 13. The race
  sheet says what each would save with the plan chosen.
- **Cogs** make gadgets better: 10, 25, 60 and 120 for each level. A first silver in a race on tour pays 1, a first gold 2.
- **Jobs** pay 1, 2 or 4 cogs. Three wait at once, and another goes up every eight hours, so a day away misses
  nothing. A job counts from when it went up. A dot appears on the trophy when one is done.

## What there is to collect

Twelve more paints and six more bodies for houses won (the last, the House cup on wheels, for all 36), the 36 cups on
the shelf, silver or gold, and an ending for each year.

## How long it takes, simulated

`pnpm --filter @ld/skirting-board-gp-core tour`. These are pretend players who always find the best plan and gadgets, so they
win nearly every gold. They are not evidence that anyone enjoys it.

| Player | Days in a house | Year one ends | Year two ends | Year three ends |
| --- | --- | --- | --- | --- |
| Two hours a day | 19 to 30 | Day 303 | Day 608 | Day 907 |
| Three visits a day | 24 to 34 | Day 354 | Day 706 | Day 1058 |
| One short visit a day | 28 to 39 | Day 413 | Day 822 | Day 1235 |

The days are counted from the start of the tour. The season before it takes two to three weeks. The longest anyone waits for a race
they have not run is two or three days. `core/tests/three-years.spec.ts` plays the middle one on every test run and fails if the
pace drifts.

## Where the numbers are

| What | File in `apps/skirting-board-gp/` |
| --- | --- |
| The houses: rooms, rules and what is on the floor | `core/src/tour/houses.ts` |
| House rules, race levels, rivals, prices, pay, cogs and jobs | `core/src/tour/config.ts` |
| Gadgets and what each does | `core/src/tour/parts.ts` |
| Circuits and furniture of the six new rooms | `core/src/track/tour-rooms.ts` |
| Paints and bodies, and what each takes | `core/src/looks.ts` |
| House names, drivers and lines | `app/src/lib/career/houses.ts` |
| Words for races, rules, jobs and gadgets | `app/src/lib/career/tour-words.ts` |
| The colours each house is drawn in | `INKS` in `app/src/lib/race/palette.ts` |

`placeOf(economy)` gives the prices, circuits and races of whichever house the team is in, home or tour. Screens read them
from there, never from the season's own numbers.

## Trying it quickly

The playtest build has "Win this house" in Settings, under Playtest tools: silver in every race left. Then go on to
the next house with the yellow button. "Skip to the …" works on tour too.
