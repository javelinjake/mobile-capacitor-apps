# Step 9: months and big days

Status: building
Size: large
Priority: 10
Summary: The village changes with the month, every day of the week has something of its own, and each month has one day everybody turns up for.

The dates, the daylight, the weather and the calendar page are in from step 2. This is what you see, and twelve days to look forward to.

## What the months look like

This part is built.

Two layers, so that 67 drawings of grass and trees are not made again:

1. **Colours.** A table in `world/art/kit/months.ts` changes the greens, the leaves, the ground, the water and the stone for each month. Every drawing goes through `box` in `world/art/paint.ts`, which swaps May's colour for this month's, so no drawing had to change for it. **May is exactly what is drawn now**, and brings nothing new. `app/tests/unit/may.txt` is a list of what everything was painted with before, and a test holds May to it.
2. **Things.** Each outdoor place gets two or three things of its own for a month, from a list per place in `world/months/`. What stands on the ground stands on tiles that are blocked all year, so the map never changes.

| Month | Colours | On the ground | In the air |
| --- | --- | --- | --- |
| May | As it is now | As it is now | As it is now |
| June | Deeper green | Foxgloves, strawberries for sale | Swifts |
| July | Yellower grass | Deckchairs, windbreaks, bunting | Bees, heat over the road |
| August | Dry grass | Sunflowers, ice cream sign | Gulls |
| September | First gold | Apples in crates, conkers | Spiders' threads |
| October | Rust and gold | Leaves to walk through, pumpkins | Leaves, mist until ten in the morning |
| November | Brown and grey | Bare trees, a bonfire being built | Breath |
| December | Blue and grey | A tree on the green, lights over the street | Breath |
| January | White on the high ground | Snow on roofs and ledges, a snowman that shrinks | Breath |
| February | Grey green | Snowdrops, ice on the puddles | Breath |
| March | First green | Daffodils, washing on every line | A kite |
| April | Bright green | Tulips, lambs on the hill, umbrellas | Petals |

- What somebody has planted (beans, pumpkins, sunflowers, lavender, onions, geraniums, the flower beds) goes by one table, `core/src/rules/planted.ts`. The drawings and the words both read it, so nobody admires a flower that is not out, and a tub somebody calls empty has only earth in it.
- Rain, wind, fog and snow from step 2 are painted here (`world/air/`), outdoors only, with a little of each on the window panes indoors. Rain leaves puddles, and in February what is left of them is ice. Nobody flies a kite in the wet, and the road only shimmers on a dry, still day. Wind leans what can lean, fog thins as you walk and comes back when you go through a door, and snow lies on roofs, ledges and walls. It is always the same 27 pictures, moved about, and nothing new is painted while you walk. When there is cloud, the sun on a floor goes in, and so do the moon and the stars. Lamplight lies in a puddle only while there is a puddle.
- Rain has a sound on each of four kinds of roof: tiles, slates, tin and glass. Wind is louder, and snow is quiet. The station used to have rain on its glass every day. Now it has it when it rains.
- The village going past the tram is outdoors, so it has the month's snow on it, and what is falling falls between it and the glass.
- For somebody who cannot see the picture, the calendar calls today "a wet Tuesday in October", and so does the first thing a screen reader says each morning. A dry day is said as well.
- "Steady lights" stops leaves, petals, rain and snow from moving.
- The indoors change by one thing each: a jug of whatever is out. There is none in May, and none in the arcade, the lens room or on the tram.
- The lighthouse is indoors, so its month is what you see from it: the end of the harbour wall, the rock, the sea and the sky.
- Every line that names a season or the weather says which months, or which weather, it is true in, with another for the rest of the year (`story/when.ts` for people, `allYear` in `places/saying.ts` for things). Twelve people have a line about one month each.

## What each day of the week has

| Day | What |
| --- | --- |
| Monday | Friends of people from the stall order. Fitz's spool, once you have it. A letter from away, after the light |
| Tuesday | Mrs Lall's music box. Something new at the tip, from August |
| Wednesday | Kerb day. The Much Rattling stall, once you have it |
| Thursday | Two cards on the notice board |
| Friday | The harbour market by lantern light. The night boat, once you have it |
| Saturday | The stall, or a big day |
| Sunday | Nobody asks for anything. Everybody is somewhere they are not in the week, and says something new |

## The big days

One in every month. The calendar shows it from the first, somebody mentions it two days before, and it is dry. **You can walk past it.** Nothing is lost, and it comes again next year with different things in it.

The frame they all stand on is built, and so are May and June, and January to April. `pnpm --filter @ld/little-fixing-core check` lists the ones still to make, and what a half-made one is missing. How to add one, file by file: [adding a big day](../reference/adding-a-big-day.md).

What the frame does for every one of them:

- **It is there all day, and open for its hours.** The place is dressed from the morning, in the colours of the month. Everybody who comes stands where it makes sense from when it opens until an hour after it shuts, and whoever runs it is there an hour before. They have something to say before, during and after, about how it went, the day after, to somebody who missed it, and a year later.
- **It starts with a word with whoever runs it, or A on the thing itself.** The village clock stands still while you play, and an hour or so goes by when you finish, so it never runs out on anybody.
- **Looking costs nothing.** After the first thing you do, walking off counts as having been: half the time goes by, and it ends kindly with whatever it had come to. Shutting the app in the middle of one is the same, in the morning.
- **The reward is once a year.** `save.bigDays[id]` has the year, how it went, and what you chose.
- **What you print for it** is one small thing, on every printer of your own once somebody has mentioned the day, or from the day before if nobody has. There is nothing to measure and nothing to carry, and it is under the jobs on the list. If you never get round to it, somebody lends you something, and it is no harder.
- **A stall on the same Saturday still happens**, before or after.

### May. Mending Morning (Saturday, high street, 9 until noon)

Free to everybody. Tables out in front of the café, and eight people with something broken in a bag. Sunita runs it, and Len has the tape.

- Open the bag, turn the thing over and look at the break through Len's glass. **Worn, snapped, melted, or a bit missing?** Then say what to print it in this time. There is a label on the back of each, with a drawing on it of where it lives, and whoever brought it tells you the rest.
- No clock. It ends when you have seen all eight, or when you wander off.
- This is where a player learns to read a break, which the bench asks for all year. If you misread the break you are told what it was before you choose the plastic, so there is always something to learn from.
- A spool for every two you read right, and everybody gets their thing mended either way: the ones you did not, Len does with tape.
- Twenty broken things. Everybody has two or three of their own and brings the next one each year, in another order, so nobody brings the same thing two years running and all twenty have been before anything comes round again.
- What you print for it is a handle for Len's glass. If you do not, Mrs Lall lends you her opera glasses.

### June. The Long Table (Saturday, harbour, 6 until 9)

The longest evening of the year, and supper for everybody down the middle of the quay. Eight tables out of twelve, no two the same height, and a quay that slopes.

- **Level the row.** Each table needs 0, 1, 2, 3 or 4 rings under it. You see the row from the side. A marble tells you which way it runs when you let it go, and it is a real one: it picks up speed, climbs a bit, rolls back and settles in the lowest place it can get to.
- There are 12 rings, so you cannot just make everything the tallest. There is always a way that uses them all or fewer.
- "Close enough" is always there: Mags folds a beer mat.
- Level all the way and the gravy gets from one end to the other. Kit has a bet on where it will stop, and there is a flag on it.
- What you print for it is the twelve rings. If you do not, Dov lends you washers.

### July. The Fete (Saturday, high street, 1 until 5)

Three stalls with something you printed on each.

- **Guess the length.** A thing on a cushion, no callipers. Slide to what you think. Somebody who has measured fifty things turns out to be good at it.
- **Hoopla.** Rings you printed on pegs you can see: choose how hard and how far left. Three goes. "Lean in" gives a steady line and takes the timing out.
- **Name the bear.** Pick from nine. Whatever you pick, somebody else picked it as well.

### August. The Regatta (Saturday, harbour, 11 until 3)

Toy boats down the harbour, one from everybody who has a reason.

- In the week before, print a boat: **three hulls** (wide, long, two side by side), and where the weight goes.
- Three heats. Before each, a flag shows the wind: set the sail in, half out or out. Then let go, and watch. No steering and no timing.
- The right hull depends on the water that day, and Mags will tell you if you ask.
- First to sixth. Kit gives whoever is last a bag of chips, and says it is the better prize.
- The cup, if you win it, goes on your shelf.

### September. The Marrow Show (Saturday, allotments, 10 until 2)

You are the judge, because you own the callipers.

- Six marrows. Measure what you like: length, middle, stalk end. Then put them in order.
- Two of them have been helped. A bung, a bit of filler, a sleeve somebody printed. **The numbers do not add up**, and that is how you find out.
- Say so, or say nothing. Both are remembered.
- Fitz comes where Fitz comes.

### October. The Lantern Walk (Saturday, allotments to the harbour, from 5)

Everybody carries a lantern with a picture in it, printed. **Thin plastic lets the light through and thick plastic does not**, so the picture only shows when it is lit. People really make these.

- You draw it: 10 squares by 10, four thicknesses. Twelve pictures to start from, or an empty one.
- "Light it" shows it glowing. Change it as often as you like. There is no right one.
- When it is dark everybody walks, with their own, and yours at the front. Yours hangs outside your house from then on.

This is the only thing in the game the player draws. It is saved on the phone and goes nowhere. On Sunday the clocks go back, and nobody agrees which way.

### November. Bonfire Night (Friday, harbour beach, from 6)

- **You choose the order.** Ten fireworks, seven to pick from (a fountain, a wheel, one that only whistles), put in a row. Printed nose cones, one colour each.
- Then it is dark and they go up, in your order, over the water, with everybody watching and saying what they think.
- The guy's hat was printed. It is always kept back at the last minute because it is a good hat.

### December. The Longest Night (Saturday, everywhere, from 4) and Christmas dinner (Sunday)

Everybody in one place, and everything you have mended working at once.

- No game. You walk through the village, in the dark, and it is all lit: the wheel, the clock, the lanterns, the organ playing the tune you chose.
- One line from each of the 20 about something **you** did, picked from the save: the side quest you answered, the present you gave, the job you did neatly.
- With the lighthouse lit, it ends on the hill with the light going round. Without it, Ida says "Next year, then", and means it kindly.
- On Sunday, dinner is in the café, in printed paper hats that are not paper. Crackers: ten jokes, all of them bad.

### January. Waking the Trees (Saturday, allotments, from 5)

A real thing people do to apple trees in January: make a noise at them until they wake up. Joyce runs it. Built.

- Three trees: two that somebody has brought in a tub, and Joyce's Bramley, which has been in the ground for a hundred and four years. Eight people have one, all with real names (a Pig's Snout, a Slack-ma-Girdle), and it is two others next year.
- **Give back the beat** that Fitz knocks out on a saucepan: four knocks, then six, then eight. Tap it in your own time, because it is the waits that are listened to and not the speed. Or point at the one you heard, out of three drawn as dots, which has no timing in it. You can hear it again as often as you like, and with things calm it is shown on a slate.
- Two goes at each. A tree that hears its own beat lights its lantern, and Joyce pours it a drink. One that does not is having a lie-in, and whoever brought it is on its side.
- Then everybody makes a noise at once. Wake none of them, and Fitz drops the pan on his foot, which does it.
- What you print for it is a rattle, with last year's peas in. If you do not, Bex lends you her second best saucepan.
- Bea comes on the railcar with her drum, if you have helped Much Rattling.

### February. The Pancake Race (Tuesday, high street, 11 until noon)

Up the high street and back along the front, with five chalk marks to flip at and something in the way at each: washing, ducks, a cat, Noor with a form. Eight of them in all, five a year, and three of the five were not there the year before. Sunita runs it. Built.

- You print the pan's grip: **thick hangs on to the first one that ought to fall off, and thin is quick, so there is time to go back for one.**
- **Run it**, and press as each one comes down. **Walk it**, and everybody walks it with you: you see what is in the way and say high or low. High gives your feet time, and low keeps it out of trouble. It is as easy to come second either way.
- Marta has never lost and does not start now. The best there is is second, by a pancake. Whoever is last gets the bowl.
- Everybody else drops one somewhere, and at the end all six go up at once and come down on somebody. Whose head yours is on is different every year.

### March. The Clocks Go Forward (Sunday, everywhere, all day)

Every clock in the village is wrong by an hour, and there are nine of them. Arthur has lost the list. Built.

- **Each is put on in a way of its own**, with a few buttons and nothing in a hurry, and a wrong one only gets a laugh: a cooker with two buttons, Pat's which is kept ten minutes fast, a cuckoo that has to be let finish, Dev's four alarm clocks, a sundial that would rather you moved, the flaps at the station, Tomasz's that was already right, one that has run backwards since 1987, and the tide clock.
- You printed the key that winds them. If you did not, Arthur's is round his neck on a string.
- Arthur remembers one thing at a time: ask him, or put one on and he remembers the next. The line at the bottom points at the nearest that is left.
- Much Rattling's is one over, and never one of the nine. Nobody is asked for a clock that there is no way to: Arthur sees to it, and does not say how.
- "That'll do" ends it whenever you like. **Miss one, and it is an hour out until the last Sunday in October**, standing where it was with a label on, and whoever lives with it has something to say.
- When it is over, the list turns up. It has been in one of four places.

### April. The Egg Hunt (Saturday, high street and garden, 10 until 1)

**You hide, they look.** Marta runs it, because she would like an hour with a book. Built.

- Twelve eggs. Six are what you printed: bright, clear (harder to see anywhere) or bouncy (they move on to the next place while nobody is looking). The rest are the ends of three spools: shiny ones are easier anywhere, wooden ones vanish next to wood, and glowing ones give themselves away in the dark. If you print none, Joyce lends you six bright ones, in the drawer.
- Thirty places, and each says what sort of place it is and how hard that egg would be to see there. On top of Arthur, under the cat, down the telescope.
- **Each of the three has told you where they will look:** up high, down low, inside things or by some food. It is somewhere else next year. Anybody sees an easy one, so whoever goes first has all of those.
- Then Wren, Bea and Kit go looking, one after another, and you watch them walk past it. Mrs Lall looks instead of Bea until there is a way to Much Rattling. Skip to the end whenever you like.
- Best is when each of the three finds two or more. All easy and it is over in four minutes. All impossible and they find a glove, forty pence and a snail, and are thrilled.
- **One is always still there**, however easy they were. You can see it in the village all year, and the next April the last to look falls over it.

## The second year

May comes round again. Everything carries on: boxes, cards, the kerb, the beach, and whatever you had left to do.

- The big days come back with different things in them, and remember how you did.
- Side quests and presents you missed can still be done.
- Nobody pretends the story starts again. There are 20 new idle lines, one for each person, a year on.

## Where

- `core/src/rules/big-days.ts` (when they are), `rules/big-day.ts` (starting, stopping and what comes of it), `rules/big-day-prints.ts` (what you print), `play/big-days.ts` (who says what), and for each day a file in `core/src/rules/big-days/` and `core/src/story/big-days/` and a folder in `core/src/games/`.
- `app/src/pages/BigDayPanel.tsx` picks the page for the day, and each game's page is in `app/src/features/big-days/<id>/`, its painting in `app/src/world/art/big-days/<id>/`, and what it puts out in the village in `app/src/world/big-days/<id>.ts`.
- Save: `bigDays`, `lantern`.

## Tests

- The same place in May and in January draws different colours, and nothing you can walk on moves.
- May is drawn exactly as it was before this step.
- Leaves, rain and snow hold still with "Steady lights" on.
- Each big day falls on the day in the table, is dry, and shows on the calendar from the first of its month.
- Missing one loses nothing you had.
- For each game: a best result can be reached, the way with no timing can reach it too, and the worst result still ends kindly.
- Mending Morning: each of the 20 broken things points at one kind of break and one plastic.
- The Long Table can always be levelled with the rings there are.
- The Regatta: every kind of water has a hull that does best, and none of the three is best on all of them.
- Waking the Trees: a beat is heard for what it was at any speed, and the other two there are to point at are plainly not it.
- The Pancake Race: somebody who walks and thinks can always come second, with either grip, and nobody can come first.
- The Clocks: each can always be put on after getting everything wrong first, and a missed one is out until October and not after.
- The Egg Hunt: somebody who listens to all three always finds a way for each of them to have some, whatever is in the box, and one is always left.
- The Marrow Show: the two that were helped can always be found from the numbers.
- A lantern is the same after closing the app.
- On the Longest Night every person has a line, for a player who did everything and one who did almost nothing.
- Day 85 is May, and nothing in the save is undone.

## Done when

You can tell the month, or the one next to it, from a screenshot with the words covered up, in every outdoor place.
