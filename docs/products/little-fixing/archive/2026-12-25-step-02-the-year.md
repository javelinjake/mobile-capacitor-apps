# Step 2: the year

Status: built
Size: medium
Priority: 3
Summary: Twelve English months of a week each, real English daylight, repairs spread through the year, weather, a calendar, a bed that skips the empty days, and a first month that is free.

Rules and pages only. How the months look is step 9.

## Why

Everybody waits three mornings between requests, and everybody starts on day 1, so they all ask at once: 46% of days have nothing to mend. And there is no year, so nothing to look forward to.

## The calendar

`core/src/rules/calendar.ts`: `monthOf(day)`, `yearOf(day)`, `firstOfTheMonth(day)`, which is the day it began. A month is 7 days and starts on a Monday. A year is 84. Day 1 is a Monday in May, year one. Day 85 is May again.

The clock shows "Tue, June" and the time: `dayAndMonth(day)`. A month longer than five letters is cut short, the way it is on a wall calendar: "Fri, Sept". On the handheld the day is over the time. Both are so that the printer's words still fit on the smallest phone. In a sentence it is "a Tuesday in June", and "last year" is added once the same month has come round again: `dayInWords(day, today)`, for the pegboard and for what a new game would lose. There are no dates by number anywhere.

**A calendar page** in the notebook, "Days": this month as a row of seven, and next month under it. It marks today, the stall, the market, the big day, when a place opens if you know about it, and parcels due. Tap a day to read what is on it, or go to it with the arrows, on a keyboard or on the handheld. The twelve months are along the top, and one that is over shows its big day if you went. A day to come with nothing on it says what is next, however far down the page it is, and there are five ways of saying that it is empty.

What a day holds is `whatsOn(village, save, day)` in `core/src/play/whats-on.ts`, and how it is said is `day-words.ts` beside the page.

- A day that is over says what you mended on it. A day with nothing on it says what is next, so there is always something to read.
- "If you know about it" means you can walk up to its gate. It says who to see, and what they need only once they have asked, because the pegboard gives nothing away either.
- Every big day is on it already, with "There's no way there yet" on one you cannot reach. Nobody is sent to it by the line at the bottom.
- When a print will crack is never on it.

## England's daylight

`lightAt(minute)` becomes `lightAt(minute, month)`. The five lights stay as they are. What changes is when they come. In village.json as `daylight`, one row a month, by the clock people use, so the changes in March and October are in it.

| Month | First light | Gold until | Orange from | Rose, and lamps, from | Blue from |
| --- | --- | --- | --- | --- | --- |
| May | before you are up | 10:00 | 16:00 | 19:00 | 21:00 |
| June | before | 9:30 | 18:00 | 20:30 | 22:00 |
| July | before | 9:30 | 18:00 | 20:15 | 21:45 |
| August | before | 10:00 | 17:00 | 19:15 | 20:45 |
| September | before | 10:00 | 16:00 | 18:15 | 19:45 |
| October | 7:15 | 10:15 | 15:00 | 17:00 | 18:30 |
| November | 7:15 | 10:15 | 14:00 | 15:45 | 17:00 |
| December | 7:50 | 10:30 | 13:45 | 15:30 | 16:30 |
| January | 7:50 | 10:30 | 14:00 | 15:45 | 17:00 |
| February | 7:10 | 10:15 | 14:45 | 16:45 | 18:00 |
| March | before | 10:00 | 15:30 | 17:45 | 19:00 |
| April | before | 10:00 | 16:00 | 18:45 | 20:30 |

**May is exactly today's light**, so the start does not change. Where first light comes after seven, you get up in the blue with the lamps on.

Everything about light follows the month: the lamps, the sky up the hill, the windows at the works, the tram's beam. Everything about people keeps its hour: tea, bed, the quiet after ten. The light coming back on waits for the dark, so in November it is on by half past five, and the last tram sees everybody home by half past nine.

## Who asks when

- `asking: { fewestMornings: 1, mostMornings: 3 }` takes the place of `morningsBetween`. How long each person waits comes from the save's seed, their name and the day, so it never changes when the app is opened again.
- `from` is the earliest day a repair can be asked for or found. Anything not in the table is as now.

| From day | Repairs |
| --- | --- |
| 6 (May) | Tram lever |
| 8 to 14 (June) | Vent clips 8, water butt tap 11, hive roof catch 11, tide clock hand 12, queue post tops 14 |
| 15 to 21 (July) | Fender plugs 15, big wheel gear 16, scarecrow's hand 18, helter skelter hooks 19, marrow cradle 21 |
| 22 to 28 (August) | Station clock hand 22, candyfloss guard 23, bench end caps 25, fog bell pad 26, lantern clips 28 |
| 29 to 35 (September) | Works door crank 29, suitcase wheel 29, skylight catch 30, canteen urn tap 32, fair organ keys 33, ghost train jaw 35 |
| 36 to 42 (October) | Telescope focus knob 36, belt roller 37, dome wheel 39, model train coupling 40, star map pins 42 |
| 43 (November) | Walking stick foot 43 |

Looking at one of these too early says why in one line, in the voice of the place: the queue posts are fine until there is a queue. A `notYet` in `story/parts/` for each. Looking at the tram stop before day 6 says what it says today. A job that was in somebody's notebook already stays there, however early it is.

The lantern clips were on day 29 to begin with. Somebody who plays only for the story had nothing else to wait for that week, and could go 32 minutes from one part to the next.

**After the light, everybody has a turn at wanting another of something**, in an order each village has of its own, and next time round they think of something else. By luck alone the people with one thing each were after it five or six times in a winter.

**Nobody repeats themselves while they have something left to say.** Say hello again and you get the newest thing they have about half the time, until you have heard it, and then whatever else you have not heard. Once you have had it all, it comes round again, whatever you heard longest ago first. The save keeps it (`heard`).

These are the numbers the simulator settled on. Thirteen kinds of player, 200 games each, and all 2,600 get to the end, on the same days whether or not they are any good at the bench, and whether or not they ever get on the railcar:

| | Harbour | Allotments | Pier | Station | Much Rattling | Works | Observatory | Lighthouse | The light |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Middle day | 6 | 8 | 16 to 17 | 22 | 25 | 29 | 36 | 43 | 46, or 47 for somebody who waits for the van |
| Month | the last weekend of May | June | July | August | August | September | October | November | November |

Nothing was ever more than two days outside its month, and that was the harbour, which is meant to open as May ends.

## The free month

- The tram lever comes on day 6, so the ticket comes up as May ends. `canGo` is unchanged: home and the high street are free for good.
- The ticket page says: it opens the harbour and everywhere past it, **and every new chapter we add**. One price, once. Settings says the same.
- Len's words when he offers it say "for good" already. They gain one line: it will still be good for whatever is built next.
- `simulate` prints how long May takes, with its new things in: 50 to 75 minutes with a first-time player's reading time added. That is everything there is to look at in the house and on the high street, read once, everybody who lives there, and Pat's lesson about the first layer. It is 54 minutes for somebody who does everything, and 35 for somebody who knows the way. It was 49 before the first layer, and 51 before ordering filament and the first side quests. Somebody who only does what the story needs is through it in 47. The boxes are still to come, in step 4, so look at it again after them.

## Weather

`weather(seed, day)`: dry, wind, rain, fog or snow, out of 100.

| | Dry | Wind | Rain | Fog | Snow |
| --- | --- | --- | --- | --- | --- |
| May | 65 | 10 | 25 | 0 | 0 |
| June | 75 | 5 | 20 | 0 | 0 |
| July | 75 | 5 | 20 | 0 | 0 |
| August | 65 | 10 | 25 | 0 | 0 |
| September | 55 | 20 | 20 | 5 | 0 |
| October | 40 | 25 | 25 | 10 | 0 |
| November | 35 | 20 | 25 | 20 | 0 |
| December | 45 | 15 | 20 | 10 | 10 |
| January | 40 | 15 | 15 | 10 | 20 |
| February | 40 | 20 | 20 | 5 | 15 |
| March | 40 | 30 | 25 | 5 | 0 |
| April | 45 | 10 | 45 | 0 | 0 |

The first two days and every big day are dry. August's Monday is a bank holiday, so it rains, and somebody says so. In this step weather changes one line of the morning, and only when there is some: nobody says so when it is dry, and it is the first line to go when there are three already. Step 7 puts more on the beach after a windy night, and step 9 paints it.

## Sleeping in

When there is nothing open, nothing printing for a job and nobody wanting a word, the bed offers: "Nobody needs anything until Friday. Sleep in until then?" When there is something and none of it minds waiting, a box or somebody you have said "Not now" to, it says "It’ll all keep until Friday" instead, and so do the calendar and the line at the bottom. It goes through each night in turn, exactly as sleeping does now, and stops on the first morning with something new: somebody asking, the next part of the story, a big day you can get to, or a stall with something to sell: in the box, still on a printer and done in time, or on a plate you have laid out that whoever helps you will put on. A week at most. Boxes do not count, because they keep. On a big day it is not offered until the day is over.

On an empty day the line at the bottom leads to bed, so nobody is sent round in circles. It says what you are saving up for, if there is still a place you need, then what the boxes in the book are waiting for ("The next printer’s free at 9:11am"), and otherwise how long you have got. When it is your stall that you are up for, it says so, and leads there once it is open. Without a ticket, once everything free is mended, it says there is more past the tram instead, because no number of nights and no bigger place will change that. Anybody who only has something to say comes before being told that nobody needs you, and before what you are saving up for as well until you have the ticket, because one of them is Len with it. The rules are `sleepsInUntil` and `sleepIn` in `core/src/play/sleeping-in.ts`. By day the bed opens the same page it does at night, with "Just sit down" on it as well.

## First, split `session.ts`

It was 496 lines long, and is under 300. It only puts the pieces together now and passes things on:

- `doors.ts`: coming and going between rooms, and the tram.
- `mornings.ts`: bed, sleeping in, nodding off, and what the morning says.
- `hours.ts`: the village clock, and what the hours bring.
- `hands.ts`: A, B and a tap. `in-front.ts`: what there is to press A on.
- `happening.ts`: what comes of a press: the new save, what is said, the page it opens, a scene that is due.
- `now.ts`: the few things all of them share, in one object.

Nothing it does has changed, and its tests are as they were.

## Tests

- Day 7 is May, day 8 is June, day 56 is December, day 57 is January, day 85 is May of the second year.
- At half past four it is light in June, orange in May and dark in December.
- Every May light is what it was before this step, minute by minute.
- One person leaves one, two or three mornings, and never none. Two people finished on the same day do not always ask again on the same day.
- A repair with a `from` cannot be asked for or found the day before, and can on the day.
- The same save has the same weather however often it is opened, and it never snows in July.
- Sleeping in stops on the first morning somebody asks, prints finish on the way, and it never goes past a big day.
- A save from before this step opens, keeps everything, and is in the month its day says.
- Without a ticket, every part that can be reached is in the house or on the high street, and there is something to do on every day of May.

## Done when

`simulate` holds the months in the map page to within three days, and no kind of player waits more than two mornings running before sleeping in is offered.

**Done, 28 December 2026.** In 200 games for each of the 27 kinds, every place opened within two days of its month, and nobody had more than two empty mornings running with no lie-in to be had.
