# Step 2: the year

Status: proposed
Size: medium
Priority: 3
Summary: Four seasons of 14 days, repairs spread across them, weather, a calendar, and a bed that skips the empty days.

Rules and pages only. How the seasons look is step 9.

## Why

Everybody waits three mornings between requests, and everybody starts on day 1, so they all ask at once: 46% of days have nothing to mend. And there is no year, so nothing to look forward to.

## The calendar

`core/src/rules/calendar.ts`: `season(day)`, `dayOfSeason(day)`, `year(day)`. A season is 14 days and starts on a Monday. A year is 56. Day 57 is spring again.

**A calendar page** in the notebook: this season as two rows of seven. It marks today, the stall, the market, the big day, when a place opens if you know about it, and parcels due. Tap a day to read what is on it.

## Who asks when

- `asking: { fewestMornings: 1, mostMornings: 3 }` takes the place of `morningsBetween`. How long each person waits comes from the save's seed, their name and the day, so it never changes when the app is opened again.
- `from` is the earliest day a repair can be asked for or found. Anything not in the table is as now.

| From day | Repairs |
| --- | --- |
| 13 | Big wheel gear |
| 15 to 18 | Tide clock hand 15, queue post tops 15, hive roof catch 16, fender plugs 17, scarecrow's hand 18 |
| 20 to 22 | Station clock hand 20, marrow cradle 22 |
| 27 to 30 | Works door crank 27, lantern clips 29, suitcase wheel 29, fog bell pad 30, skylight catch 30 |
| 31 to 38 | Ghost train jaw 31, canteen urn tap 32, fair organ keys 33, telescope focus knob 34, belt roller 36, dome wheel 38 |
| 43 to 44 | Star map pins 43, walking stick foot 43, model train coupling 44 |

Looking at one of these too early says why in one line, in the voice of the place: the queue posts are fine until there is a queue. That is 22 new lines, a `notYet` in `story/parts/`.

Tried on 12 simulated games for each kind of player: places open on days 3, 7, 13, 20, 27, 34 and 43, the ending comes on about day 47, and the repairs fall 28, 17, 10 and 5 to a season.

## Weather

`weather(seed, day)`: dry, wind, rain or fog, out of 100.

| | Dry | Wind | Rain | Fog |
| --- | --- | --- | --- | --- |
| Spring | 60 | 15 | 20 | 5 |
| Summer | 80 | 10 | 10 | 0 |
| Autumn | 35 | 25 | 25 | 15 |
| Winter | 45 | 20 | 20 | 15 |

The first two days and every big day are dry. In this step it changes one line of the morning. Step 7 puts more on the beach after a windy night, and step 9 paints it.

## Sleeping in

When there is nothing open, nothing printing for a job and nobody wanting a word, the bed offers: "Nobody needs anything until Friday. Sleep in until then?" It goes through each night in turn, exactly as sleeping does now, and stops on the first morning with something new. A week at most.

## First, split `session.ts`

It is 496 lines long. Take out `doors.ts` (coming and going between rooms) and `mornings.ts` (bed, sleeping in, what the morning says). Nothing it does changes, and its tests stay as they are.

## Tests

- Day 14 is spring, day 15 is summer, day 57 is spring of the second year.
- Two people finished on the same day do not always ask again on the same day.
- A repair with a `from` cannot be asked for or found the day before, and can on the day.
- The same save has the same weather however often it is opened.
- Sleeping in stops on the first morning somebody asks, prints finish on the way, and it never goes past a big day.
- A save from before this step opens, keeps everything, and is in the season its day says.

## Done when

`simulate` holds the opening days above to within two days, and no kind of player waits more than two mornings running before sleeping in is offered.
