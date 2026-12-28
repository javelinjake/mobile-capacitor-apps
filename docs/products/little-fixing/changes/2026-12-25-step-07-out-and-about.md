# Step 7: out and about

Status: building
Size: large
Priority: 8
Summary: Four small games away from the bench: sorting the beach into filament, taking things apart, hook a duck and the claw. And a stall where every answer is right for somebody.

## Why

Walking is 39% of the time and there is nothing to do on the way. The stall is the one thing that plays differently, there are only about two evenings of it, and one answer always wins.

Each of these feeds the printer or uses something you printed.

## The beach

**Pick up, sort, wind, print.** Real people do this with bottle tops.

1. **The tideline**, below the promenade from day 5, and by the harbour once it is open. Three to five things to pick up each morning, and eight when it blows (step 2's weather: if it is windy today, it was windy all night). Walk over and press A, or tap one. It is on the way to somewhere, and nobody ever asks you to go: one line from Wren in May says it is there.
2. **Sorting**, at Dov's from the day the harbour opens. Bits come along a belt **that waits for you**. Put each in the right tub: tops, rope, or not plastic at all. Turn a bit over to see its mark. Ten a go. Drag it, flick it, press the tub or use the arrows. Say Not now half way and it is as you left it, tomorrow too: what is in the tubs is kept in the village, and the same ten are waiting whatever else you have picked up. A 2 or a 5 in the triangle melts. So does rope that melts instead of fraying. A shell, sea glass, a tin top, string, weed and a rubber ring do not. Each one in the right tub rings a note higher than the last, so ten right are a small tune. A wrong one only thuds, and the tune waits.
3. **Winding.** Ten sorted bits make three prints of Beach filament. Seven or more in the right tub and it comes out speckled and even. Fewer and it comes out lumpy, which prints the same and looks funny. The save counts how many lumpy prints are left, and they are used first.

Now and then the tide leaves something that is not for melting. There are 24, and they go on a page in the notebook with a line about each. It is behind a button, Finds, that turns up once you have picked something up:

| Kind | Finds |
| --- | --- |
| Lost toys | A brick with two studs, half a yo-yo, a small plastic goose, a wheel off something quick, a soldier with a flower, a dice with no four |
| From boats | A cork float, a brass ring, a label in another alphabet, a glass ball, a bell with no clapper, a very old button |
| From the village | One of Kit's forks, a page of Noor's, a key to nothing, a marrow ribbon, a tram ticket from 1987, a gnome's hat |
| Sandbank only | A sea bean, a shark's tooth, a piece of the old pier, a bottle top with a crown on it, half a compass, a first try at the lens gear |

**How often.** Four mornings in every seven have a find on them, and the dice say which. The tide has its own order for the 18 and goes round it, so you never get one twice until you have all of them, and never the same one twice in a week. Somebody who goes along five days in seven has all 18 by the end of the year in every one of 200 villages, and four days in seven does it in 95 of every 100.

**The sandbank.** Five or six things a morning and nine when it blows, bigger, so each counts as two for the belt, and a find on three mornings in seven. Mags rows you out once everything at the harbour is put right, side quests and all (step 6). Until then her dinghy is tied up at the edge of the beach.

**What it does to the year.** Nothing opens a day sooner or later for it. Somebody who goes along four mornings a month and sorts what they find makes 4.8 hours of play into 5.1, and the light still comes on day 46 (`simulate`, 200 games of 200 finished).

## Taking things apart

**Wednesday is kerb day.** Something broken is outside somebody's door with a note: PLEASE TAKE. It goes under your arm, in the way of nothing else you are carrying, and you take it apart on the bench in your room, today or another day. The bench is by the bathroom door, clear of the shelf from Your house. Nobody mentions kerb day while you are down the line.

- You see it from above, with screws, clips, panels, wires, gears and springs lying over each other. **A thing comes off when nothing is on top of it**, and what looks as though it is on top is on top. Tap a screw to turn it out, slide a panel away. Whatever is off goes to its own place beside the thing, so at the end all of it is laid out in a row.
- Pull something still held down and it creaks, moves a hair, and what to take off first lights up. Pull at the bit that failed too soon and it says that it comes out last. Nothing breaks. A thumb that lands right beside a small screw gets the screw, and one on the hole through a gear gets the gear.
- In the middle is the one bit that failed. Look at it under the glass, and pick why from three pictures. There are four ways to break: worn, snapped, melted and a bit missing (`core/src/games/breaks.ts`). It is the same reading of a break that Mending Morning asks for (step 9). A wrong pick is told what to look for, and picks again.
- You get its design, and three screws and springs for **the jar on your bench**. One from the jar puts right anything you have mended that droops, sticks or rattles, whoever it is for and wherever they live, there and then, in place of printing it again. It is no use on a gear that is in backwards, something that snapped or a bit that sticks out. What it steadies is put right for good, so it counts towards its place. This is instead of a few side quests taking them: it is one use, it is always there, and you can see how many you have left.

One each Wednesday, and one a week in the skip by the works from day 28, until there have been twelve: toaster, desk lamp, cassette player, wind-up mouse, alarm clock, electric whisk, toy train, bread bin, bath toy, reading light, joke box, bee radio. They give the twelve designs in step 6, in that order, however many Wednesdays you miss. Leave one and it is there the next week. The skip has first call on what is left, so the last of the twelve is in the skip and not by a door, and the calendar promises no kerb day for it.

Nobody asks you to. It is in the calendar from the first morning, and the line at the bottom only mentions it when there is nothing better to do, and never when Len is holding out the ticket. Sleeping in stops at a kerb day, says that is all it is, and can go on from there.

Each is a list of layers in `core/src/games/things/`, a file for each kind of thing. The rules are in `core/src/games/apart.ts` and `core/src/rules/kerb.ts`, and every day, door and number is in `apart.json`. `check` proves each one can be taken to bits in any order, has one failed bit that was under something, points at one way of breaking, and has a trick no other has.

| Thing | Its trick |
| --- | --- |
| Toaster | A screw under a sticker |
| Desk lamp | A clip you can only get to with a panel half off |
| Cassette player | A door that wants a button pressing |
| Wind-up mouse | An eye that is a screw |
| Alarm clock | A spring that has to come last |
| Electric whisk | Two that only come out together |
| Toy train | A nut that wants the spanner you find on the way |
| Bread bin | A knob that is only for show, and slats from the far end |
| Bath toy | Water that has to be let out first |
| Reading light | A screw that turns the other way |
| Joke box | A box in a box in a box |
| Bee radio | A real bee, who moves when asked |

## The pier's games

**Built.** You mended them. Now they work, one go each a day, free.

| Game | Opens with | How it plays | With no timing |
| --- | --- | --- | --- |
| Hook a duck | Hook a duck rings | Eight ducks go round. Lower the hook when a ring is under it. Three tries to a go, and it says whether you were too soon or too late. The number underneath is the prize | "Hold the water" stops them, and you pick. With "Steady lights" it is held already |
| The claw | Claw finger | Slide it along, slide it back, drop it, once. It grips as well as the finger you fitted: of a hundred things right under it, a neat finger holds 95, one that will do 75, a poor one 40, less a little for a heavy thing and for catching one by its edge | There is none |

**Prizes.** Each has somewhere to go, or it is not offered.

- **A duck**, for the edge of your bath. There are nine, each with a name and a line, and you never win one twice.
- **A dragon egg**, in the box for the stall.
- **A small spool of a finish**, two prints. Not until there is somewhere to sell a thing or a drawing to make in one, and Pat's van goes by the same rule. Until then there is an egg in its place.
- **A card for the notice board.** Pinned up with the others, for whoever runs the game, and it pays well over the odds. Not when there are three on it already. Until then number 4 is not on the water.

**A game never gives nothing.** Missing gives a kind word and tomorrow's go. Dropping the claw on bare floor, or on the bear, is not a go at all: the bear lives there. What comes of a go is settled and saved the moment the hook or the claw goes down, so closing the page loses nothing and gives no new tries.

**When the claw drops something, it says why.** The day has one roll of the dice. If the middle would have held on that roll, it says so. If a neater finger would have, it says that. If neither, it was bad luck, and nobody pretends otherwise.

**By ear, and without looking.** There is a small sound as each duck comes to the hook, early enough to press after hearing it. Everything in the claw's case is on a list for a screen reader, and one press sends the claw to it.

Olwen and Mr Cole say something as you turn away, one of three things for each way it can end, and have something to say about it later in the day. A go you have not had they mention now and then, never every time. When whoever runs it is not there, there is something to read instead.

The rules are in `core/src/games` with every number in `numbers.json`, the words in `core/src/story/games.ts`, and the pages in `app/src/features/pier-games`. Today's go is `goes` on the save, and the ducks are in `finds` with ids that start `duck-`. The simulated player who never misses a go makes 4.8 hours of play into 5.3 (200 games of 200 finished), and is not a day later to the light than the one who never has one.

Like the beach, it is there to be found and never a job: the line at the bottom and the calendar do not mention either of them, and nor does the bed (`never-a-job.spec.ts`, `beach-play.spec.ts` and `pier-games.spec.ts`).

## The stall

*Built.*

It opens on the first Saturday after the pegs are in, or from **day 13 on Pat's step** if they are not, so nobody waits for it. Three to five people stop.

Each person wants one of four things, and **you can tell from what they say and how they stand**.

| Who | How you can tell | What to say | Otherwise |
| --- | --- | --- | --- |
| A neighbour | Turns it over to look for who made it | "It was Fitz's." Full price, and a friend's box on Monday | Pays the ticket |
| A bargain hunter | Looks at the ticket first | "Call it £18." Buys two | Puts it back |
| A collector | Has gloves on, or asks which number it is | "It's on the ticket." Pays it and does not blink | A fifth off makes them suspicious |
| Somebody not sure | Holds it upside down | "Shall I show you?" They stay and watch, and so do two more people | Pays the ticket |

You are never told off for a wrong one. `check` tests that each customer's words point at one kind and no other, as it does for plastics. A thing in a finish sells for a third more, and you choose what goes on the table.

- **Pat's step** is every Saturday until the pegs are in, and she says so on the Monday of the week before, so there is time to print something. It is the same evening with the same rules, and Pat minds it with you in place of Bex. On a Saturday with something on in the evening it is out early, like the other one, and the box in the morning says whose step it is, in case that is news. Anything else new waits for another morning, so the hours are never crowded out.
- **What goes on the table.** Before anybody comes you see what is in the box, a kind of thing to a line, and press any you would sooner keep. What you kept back is kept back next week as well, until you say otherwise. With only one thing in the box there is nothing to choose, so you are not asked, unless it is one of your drawings: that might be somebody’s present, and the page says so.
- **What’s at the front**, from the third week. Whoever minds the stall has heard something about who is out tonight: a wedding, birthdays, nobody with any change, a win on the raffle, old neighbours, a new baby. You put one thing at the front. The right one goes before anybody has stopped, for a third over its ticket. The wrong one is still there with the rest, and the evening is the same as it would have been. It is never the same thing two weeks running, there is always something right and something wrong to put there, and when there could not be nobody asks (`core/src/rules/at-the-front.ts`).
- **Four answers, always in the same places:** "Keep to £24", "Call it £19", "Whose it was" and "How it works". A thing nobody has had yet has no whose, so that one is greyed out and says so, and no neighbour asks about it.
- A bargain hunter buys two at a fifth off, if there are two. Up to two of the people watching over the shoulder of somebody who is not sure buy something as well. A neighbour's friend is in Monday's box.
- How they stand is in the picture as well as the words: a neighbour has it on its side, a bargain hunter has hold of the ticket, a collector has white gloves, and somebody not sure has it upside down with two people behind.
- **The table down the line on a Wednesday** goes by the same rules, out of the same box.
- There are 32 customers, eight of each kind, who take it in turns a week at a time, so it is weeks before you hear the same thing said again (`core/src/story/customers.ts`), and the rules are `core/src/rules/haggling.ts`.

## Tests

- The same morning has the same things on the beach however often you come back, and what you pick up stays picked up.
- A windy night leaves eight, and nine on the sandbank.
- Going most days finds all 18 in a year, and never the same one twice in a week.
- The beach is never a reason to be got out of bed, and never the line along the bottom.
- Ten bits, seven right: three prints of even filament. Six right: three of lumpy.
- Half a go at sorting is still there after a night, a restart and another bit in your bag.
- Nothing comes off while something is on top of it, and every one of the twelve can be finished, in whatever order you go at it.
- What you leave on the kerb is there the next week, and all twelve can be had however many Wednesdays you miss.
- One from the jar puts right something that droops, sticks or rattles, a side quest’s and Much Rattling’s too. Never a gear that is in backwards, something that snapped, or a bit sticking out: those want printing again.
- A neat claw finger holds more often than a droopy one, over a thousand goes with the same dice.
- With the water held, hook a duck reads no clock.
- Bare floor and the bear are not a go, and a prize with nowhere to go is never offered.
- What the claw says would have held does hold, on the same day's dice.
- A press up to half a second after the sound of a duck has that duck.
- For each kind of customer, exactly one answer does best.
- Each find and each duck is counted once.

## Done when

The simulated player spends less than a third of the time walking, and a playtester goes to the beach on the way to something else.

**Half of it, 28 December 2026.** Everything on this page is built, and somebody who does a bit of everything walks for less than a third of the time (`simulate`). Nobody has been watched going to the beach on the way to something else. That wants a playtest with a person.
