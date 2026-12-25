# Step 9: seasons and big days

Status: proposed
Size: large
Priority: 10
Summary: The village changes colour four times a year, every day of the week has something of its own, and each season has one day everybody turns up for.

The dates, the weather and the calendar page are in from step 2. This is what you see, and four days to look forward to.

## What the seasons look like

Two layers, so that 67 drawings of grass and trees are not made again:

1. **Colours.** A table in `world/art/kit/seasons.ts` swaps the greens, the sky and the light for each season. Everything painted through `kit/colours.ts` follows.
2. **Things.** Each outdoor place gets three or four things of its own, there for one season.

| Season | Colours | On the ground | In the air |
| --- | --- | --- | --- |
| Spring | As it is now | Daffodils, seedlings, puddles | Petals |
| Summer | Yellower grass, long light until nine | Deckchairs, sunflowers, striped awnings | Swifts, heat over the road |
| Autumn | Rust and gold, lamps lit from five | Leaves to walk through, pumpkins, smoke | Leaves, mist in the morning |
| Winter | Blue shadows, bare trees, lamps lit from four | Snow on roofs and ledges, a snowman that grows a little each week | Snow, breath |

- Rain, wind and fog from step 2 are painted here. Rain has a sound on each kind of roof.
- "Steady lights" stops leaves, petals and snow from moving.
- The indoors change by one thing each: a jug of whatever is out.
- Go through the 850 lines there now for ones that name a season, and give each a second line. There are only a handful.

## What each day of the week has

| Day | What |
| --- | --- |
| Monday | Friends of people from the stall order. Fitz's spool, once you have it |
| Tuesday | Mrs Lall's music box. Something new at the tip, from day 28 |
| Wednesday | Kerb day. The Much Rattling stall, once you have it |
| Thursday | Two cards on the notice board |
| Friday | The harbour market by lantern light. The night boat, once you have it |
| Saturday | The stall, or a big day |
| Sunday | Nobody asks for anything. Everybody is somewhere they are not in the week, and says something new |

## The big days

One Saturday in each season. The calendar shows it from the first day, somebody mentions it two days before, and it is dry. **You can walk past it.** It comes again next year.

### Mending Morning, spring, day 6

Free to everybody, on the high street. Tables out, and eight people with something broken in a bag.

- You turn the thing over and look at the break. **Worn, snapped, melted, or a bit missing?** Then say what to print it in this time.
- No clock. It ends when you have seen all eight, or when you wander off.
- This is where a player learns to read a break, which the bench asks for all year.
- You get a spool for every two you read right, and everybody gets their thing mended either way.
- Twenty broken things to draw eight from, so the second year is different.

### The Regatta, summer, day 27

Toy boats down the harbour, one from everybody who has a reason.

- The week before, print a boat: **three hulls** (wide, long, two side by side), which way up, and where the weight goes.
- Three heats. Before each, a flag shows the wind: set the sail in, half out or out. Then let go, and watch. No steering and no timing.
- The right hull depends on the water that day, and Mags will tell you if you ask.
- You come somewhere from first to sixth. Kit gives whoever is last a bag of chips, and says it is the better prize.
- The cup, if you win it, goes on your shelf.

### The Lantern Walk, autumn, day 41

Everybody carries a lantern with a picture in it, printed. **Thin plastic lets the light through and thick plastic does not**, so the picture only shows when it is lit. People really make these.

- You draw it: 10 squares by 10, four thicknesses. Twelve pictures to start from, or an empty one.
- "Light it" shows it glowing. Change it as often as you like. There is no right one.
- At seven it is dark, and everybody walks from the allotments to the harbour, with their own, and yours at the front.
- Yours hangs outside your house from then on.

This is the only thing in the game the player draws, and it is saved on the phone and goes nowhere.

### The Longest Night, winter, day 55

Everybody in one place, and everything you have mended working at once.

- No game. You walk through the village, in the dark, and it is all lit: the wheel, the clock, the lanterns, the organ playing the tune you chose.
- One line from each of the 20 about something **you** did, picked from the save: the side quest you answered, the present you gave, the job you did neatly.
- With the lighthouse lit, it ends on the hill with the light going round. Without it, Ida says "Next year, then", and means it kindly.
- Then you sleep in, and the calendar turns over.

## The second year

Spring comes round again. Everything carries on: boxes, cards, the kerb, the beach, and whatever you had left to do.

- The four big days come back with different things in them.
- Side quests and presents you missed can still be done.
- Nobody pretends the story starts again. There are 20 new idle lines, one for each person, a year on.

No more story than that in this plan.

## Where

- `core/src/rules/big-days.ts`, and one file each in `core/src/games/`: `mending.ts`, `regatta.ts`, `lantern.ts`.
- `core/src/story/big-days/`, about 250 lines of writing.
- Save: `lantern?: string` (100 characters), `bigDays: Record<string, { year: number, place?: number }>`.

## Tests

- The same place in spring and in winter draws different colours, and nothing you can walk on moves.
- Leaves and snow hold still with "Steady lights" on.
- Each big day falls on a Saturday, and shows on the calendar from the first day of its season.
- Missing one loses nothing you had.
- Each of the 20 broken things points at one kind of break and one plastic.
- Every kind of water has a hull that does best, and none of the three is best on all of them.
- A lantern is the same after closing the app.
- On the Longest Night every person has a line, for a player who did everything and one who did almost nothing.
- Day 57 is spring, and nothing in the save is undone.

## Done when

You can tell the season from a screenshot with the words covered up, in every outdoor place.
