# Step 9: months and big days

Status: built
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
| Saturday | The stall, or a big day. When a big day is in the evening, the stall is out from eleven until four instead of five until ten, and the bed, the morning and the calendar all say so |
| Sunday | Nobody asks for anything. Everybody is somewhere they are not in the week, and says something new |

## The big days

One in every month. The calendar shows it from the first, somebody mentions it two days before, and it is dry. **You can walk past it.** Nothing is lost, and it comes again next year with different things in it.

The frame they all stand on is built, and so are all thirteen. `pnpm --filter @ld/little-fixing-core check` says so, and what a half-made one would be missing. How to add one, file by file: [adding a big day](../reference/adding-a-big-day.md).

What the frame does for every one of them:

- **It is there all day, and open for its hours.** The place is dressed from the morning, in the colours of the month. Everybody who comes stands where it makes sense from when it opens until an hour after it shuts, and whoever runs it is there an hour before. They have something to say before, during and after, about how it went, the day after, to somebody who missed it, and a year later. How it went is never left to luck: the first person you talk to the next day who has something to say about it says it, and so does the first who remembers last year's, in the two days before the next.
- **It starts with a word with whoever runs it, or A on the thing itself.** The village clock stands still while you play, and an hour or so goes by when you finish, so it never runs out on anybody.
- **Looking costs nothing.** After the first thing you do, walking off counts as having been: half the time goes by, and it ends kindly with whatever it had come to. Once there is nothing left to do in it, it goes the way it went, however the page is shut. If the app is shut in the middle of one, it carries on from there when you come back that day, with whatever you had settled still settled. If you never do, you were still there: nobody says they missed you, and what there was for it is kept for you until the morning.
- **The reward is once a year.** `save.bigDays[id]` has the year, how it went, and what you chose.
- **What you print for it** is one small thing, on every printer of your own once somebody has mentioned the day, or from the day before if nobody has. There is nothing to measure and nothing to carry, and it is under the jobs on the list. If you never get round to it, somebody lends you something, and it is no harder.
- **A stall on the same Saturday still happens**, before or after.

### May. Mending Morning (Saturday, high street, 9 until noon)

Free to everybody. Tables out in front of the café, and eight people with something broken in a bag. Sunita runs it, and Len has the tape.

- Open the bag, turn the thing over and look at the break through Len's glass. **Worn, snapped, melted, or a bit missing?** Then say what to print it in this time. There is a label on the back of each, with a drawing on it of where it lives, and whoever brought it tells you the rest.
- No clock. It ends when you have seen all eight, or when you wander off.
- This is where a player learns to read a break, which the bench asks for all year. If you misread the break you are told what it was before you choose the plastic, so there is always something to learn from.
- A spool for every two you read right, and everybody gets their thing mended either way: the ones you did not, Len does with tape.
- Twenty broken things. Everybody has two or three of their own and brings the next one each year, in another order, so nobody brings the same thing two years running. Some have two and some have three, so it is six years before the same eight are on the table together again.
- As each one goes home, somebody at the table says how you are getting on: how Len feels about the tape, mostly. It is other people, saying something else, the next year.
- What you print for it is a handle for Len's glass. If you do not, Mrs Lall lends you her opera glasses.

### June. The Long Table (Saturday, harbour, 6 until 9)

The longest evening of the year, and supper for everybody down the middle of the quay. Eight tables out of twelve, no two the same height, and a quay that slopes.

- **Level the row.** Each table needs 0, 1, 2, 3 or 4 rings under it. You see the row from the side. A marble tells you which way it runs when you let it go, and it is a real one: it picks up speed, climbs a bit, rolls back and settles in the lowest place it can get to.
- There are 12 rings, so you cannot just make everything the tallest. There is always a way that uses them all or fewer.
- **The gull is always on the head of whoever the gravy would stop at now.** He hops along as you put a ring under, so you can see what each one has done, and he goes when it is level, because there is nothing in it for him. He is told to somebody who cannot see him.
- Somebody is always at your elbow, about what is so just now: that one is too high, that there is only the one left, or that the gull is on Kit's head and nobody is to move. Everybody sits somewhere else each year.
- "Close enough" is always there: Mags folds a beer mat.
- Level all the way and the gravy gets from one end to the other. Kit has a bet on where it will stop, and there is a flag on it.
- What you print for it is the twelve rings. If you do not, Dov lends you washers.

### July. The Fete (Saturday, high street, 1 until 5)

Three stalls along the front of the shops, in any order, with a rosette at each. Mrs Lall runs it.

- **Guess the length.** A thing on a cushion, no callipers. Slide to what you think, and the slider plays lower as it gets longer. The one thing you are told is that the ring beside it is 120 mm across, which is chalked inside it, so anybody who counts it in rings, to the nearest quarter, beats the five people who have guessed already. Being as near as the nearest of them is a rosette as well. Somebody who has measured things all year sees a band on the slider that it is somewhere inside, and the band gets narrower the more they have measured.
- **Hoopla.** Your rings, five pegs with a prize behind each, and three goes: how far left, and how hard. Your hand sways, and "Lean in" holds it still for good. The wind carries the far ones, and whoever is behind the pegs says which way you missed. Two over is a rosette.
- **Name the bear.** Nine names on the board, and the name is on its label. Three people each know one thing about it, and the three together leave one name. Whatever you pick, somebody else picked it as well.
- What it comes to: a spool of wood finish for three rosettes, a spool of TPU for two, two stamps for one, and for none, a coconut nobody has ever opened, and a stamp.
- What you print for it is the hoopla rings. If you do not, Mrs Lall lends you her bangles.
- Next year there is something else on the cushion, the pegs are somewhere else with other prizes on them, and the bear has another name, never one it has had before until they run out.

### August. The Regatta (Saturday, harbour, 11 until 3)

Six toy boats down the harbour: yours, Dov's (for sale), Wren's (with a digger on), Noor's (a form, folded), Fitz's (a courgette) and Len's (which has come out as a tram). Mags runs it, and Olwen has the megaphone.

- In the week before, print a boat: **three hulls** (wide, long, two side by side). On the day you can still change your mind, because Mags has the other two in a bucket, and that is also what she lends you if you printed none. Then you choose where the weight goes, which is one brass nut.
- **The water is different every year**: flat, chop, or long rollers, in turn. Each has a hull and a place for the nut that suit it, no hull is best on all three, and Mags tells you if you ask.
- Three heats, with the wind from ahead, across and behind, in another order each year. A flag shows it: set the sail in, half out or out. Then let go, and watch. No steering and no timing. "Shout!" makes no difference at all, and everybody can hear you.
- Everybody runs along the harbour wall beside their own boat, and Olwen says what is happening. With things calm nothing moves by itself, and you go from one thing that happens to the next.
- Six points for first down to one for last, over the three heats. The right boat with the right sails always wins, one thing wrong is still mostly in the front half, and everything wrong is always last.
- The cup is on top of the cupboard in your room until the morning of the next Regatta, and there is a spool of silk finish in it. Miss that one and somebody else has won it. Anywhere in the middle is three stamps. Kit gives whoever is last a bag of chips, and says it is the better prize. When that is you, there is a spool of PLA in the bottom of the bag.
- Wander off after a heat and Mags sails the rest for you, with the sail half out. Once the last heat is off there is nothing left for her to do, so going then only misses the end of it.

### September. The Marrow Show (Saturday, allotments, 10 until 2)

You are the judge, because you own the callipers. Joyce runs it, and there are six marrows on an ironed cloth: always Fitz's, and five out of nine other people's.

- Measure what you like: length, middle, stalk end. Each number goes in your notebook, and you can put a question mark by any of them, in pencil.
- **Every marrow is three times as long as its middle, and half its middle at the stalk.** Joyce tells you that. Two of them have been helped, with a bung, a bit of filler or a sleeve somebody printed, and each of those has one number that does not go with the other two. She does the sum for you once you have all three, does it again whenever you ask, and leaves you to look at it.
- Everybody swears theirs is all marrow, and all of them sound guilty.
- Then three rosettes, biggest first, by the three numbers added up. At least one of the biggest three is always one that has been helped, so measuring for size alone is not enough.
- If anything has a question mark by it: say so, or say nothing. Say so, and the two of them own up. Say nothing, and they thank you round the back. Both are a spool of glow finish, and both are remembered: one of the two is always back next year with an honest one, and says something about it at the start, when it is somebody else's turn to be tempted. Walking off without an answer is saying nothing.
- Fitz comes second. Wherever you put him, something happens, and he is second. If the other two are honest but not the biggest, Joyce quietly moves them to the ones that are.
- Miss one, and it falls off on the way home, which is a spool of PETG. Pin a rosette on one, and it comes off with a piece: over two sheds and into a pond, and two stamps. Name somebody honest, and Joyce cuts their marrow in half to see, and everybody has some with butter.
- What you print for it is long jaws for your callipers. If you do not, Joyce lends you two wooden spoons and some string.
- Wander off half way and Joyce finishes it with string. String stretches.

### October. The Lantern Walk (Saturday, allotments to the harbour, from 5)

This part is built.

Everybody carries a lantern with a picture in it, printed. **Thin plastic lets the light through and thick plastic does not**, so the picture only shows when it is lit. People really make these.

- You draw it, at Wren's bench at the allotments: 10 squares by 10, four thicknesses. A finger draws, or the arrows do. There are twelve pictures to start from in Wren's folder, or an empty one, and they are not the same twelve each year. Leafing through them is only looking. Last year’s of your own is in there too, even if the app is shut half way through this one.
- "Light it" shows it glowing. Change it as often as you like. There is no right one: only one with something on it that lets enough light out to walk by. A bare one is a lamp, and one that is thick all over is a box with a light shut in it, and those end kindly as well.
- Then everybody walks, with their own, from the allotments through the high street to the quay, and they guess what yours is. Tomasz's is half done. He was late, and it prints from the bottom up.
- They all hang on a rail at the harbour for the rest of the night, and yours is by your front door from then on.
- What you print for it is the frame. If you do not, somebody lends you one.

This is the only thing in the game the player draws. It is saved on the phone and goes nowhere. On Sunday the clocks go back, and nobody agrees which way.

### November. Bonfire Night (Friday, the harbour, from 6)

This part is built.

- **You choose the order.** Ten tubes of sand along the quay, and a box with ten fireworks in it, of seven kinds: a fountain, a wheel, a candle, a rocket, a willow, a crackler, and one that only whistles.
- **Five people have each asked for something**: "the wheel before the willow", "never two bangs together", "that one last". There is always an order with all five in it, and no order that is not a good show. Any tube you leave empty, Kit fills with his eyes shut.
- Then it is dark and they go up, in your order, one press at a time, over the water, with everybody watching and saying what they think.
- What you print is the guy's hat. It is always kept back at the last minute, because it is a good hat. If you do not print one, Fitz lends his.
- It is all on the quay and not on the beach, where everybody can stand in a row and see out over the water.

### December. The Longest Night (Saturday, everywhere, from 4) and Christmas dinner (Sunday, the café, noon until 4)

Both of these are built. They are the only two big days that stand next to each other, so both are news in the days before, and both have something to print.

The Longest Night is everybody in one evening, and everything you have mended working at once.

- No game. There is a jam jar on the big tree for each of the twenty people who live here. You put the star on, Bex's lamp is lit, and the rest light one at a time as you walk round the village in the dark and hear them. There is a lamp on the ground beside every single thing you ever mended.
- One line from each of the twenty about something **you** did, picked from the save: a job for them, one you did neatly, the present you gave, what you chose in their side quest, or how a big day went. Next year it is about something else.
- The tree's own page has all twenty jars on it. Tap one that is lit to hear it again, or one that is not to hear where they are.
- With the lighthouse lit, it ends on the hill with the light going round. Without it, it ends under the tree, and Ida says "Next year, then", and means it kindly. You can finish it from the tree whenever you like, without hearing anybody.
- What you print is the star. If you do not, Dov lends a lobster, and it stays up as long as the star would have.

On Sunday, dinner is in the café: three tables in one cloth, and everybody there is.

- **Five crackers, each with somebody different on the other end.** Three pulls and it goes off. There is a thing of no use in it, and a joke.
- **You finish the joke.** There are three answers: one that makes sense, one that is a bit odd, and one that is so bad it has to be the one. What you are after is the groan. Wren will tell you which it is, as often as you ask.
- Twenty jokes, all of them bad, and each is about whoever you pull that cracker with. Two for each person, and none comes round until four years have gone by, whoever is at the table.
- Five groans is the best there is. Hardly any is its own ending: you answered them so sensibly that Mrs Lall took notes.
- Then the lights go out, and the pudding is carried in on fire, all the way from the counter.
- What you print is the hats: paper hats that are not made of paper. Everybody has one on from when you sit down. If you do not print them, Kit's are made of chip paper.

### January. Waking the Trees (Saturday, allotments, from 5)

A real thing people do to apple trees in January: make a noise at them until they wake up. Joyce runs it. Built.

- Three trees: two that somebody has brought in a tub, and Joyce's Bramley, which has been in the ground for a hundred and four years. Eight people have one, all with real names (a Pig's Snout, a Slack-ma-Girdle), and it is two others next year.
- **Give back the beat** that Fitz knocks out on a saucepan: four knocks, then six, then eight. Tap it in your own time, because it is the waits that are listened to and not the speed. Or point at the one you heard, out of three drawn as dots, which has no timing in it. You can hear it again as often as you like, and with things calm it is shown on a slate.
- Two goes at each. A tree that hears its own beat lights its lantern, and Joyce pours it a drink. One that does not is having a lie-in, and whoever brought it is on its side.
- Then everybody makes a noise at once. Wake none of them, and Fitz drops the pan on his foot, which does it.
- What you print for it is a rattle, with last year's peas in. If you do not, Bex lends you her second best saucepan.
- Bea comes on the railcar with her drum, if you have helped Much Rattling.

### February. The Pancake Race (Tuesday, high street, 11 until noon)

Up the high street and back along the front, with five chalk marks to flip at and something in the way at each: washing, ducks, a cat, Noor with a form. Eight of them in all, five a year, and three of the five were not there the year before. Sunita runs it, and there is no tram in the picture while it is on. Built.

- You print the pan's grip: **thick hangs on to the first one that ought to fall off, and thin is quick, so there is time to go back for one.**
- **Run it**, and press as each one comes down. **Walk it**, and everybody walks it with you: you see what is in the way and say high or low. High gives your feet time, and low keeps it out of trouble. It is as easy to come second either way.
- Marta has never lost and does not start now. The best there is is second, by a pancake. Whoever is last gets the bowl.
- Everybody else drops one somewhere, and at the end all six go up at once and come down on somebody. Whose head yours is on is different every year.

### March. The Clocks Go Forward (Sunday, everywhere, all day)

Every clock in the village is wrong by an hour, and there are nine of them. Arthur has lost the list. Built.

- **Each is put on in a way of its own**, with a few buttons and nothing in a hurry, and a wrong one only gets a laugh: a cooker with three buttons and a note, Pat's which is kept ten minutes fast, a cuckoo that has to be let finish, Dev's four alarm clocks (after eight presses he mutters which one is next), a sundial that has to be talked round, the flaps at the station, Tomasz's that was already right, one that has run backwards since 1987, and the tide clock.
- You printed the key that winds them. If you did not, Arthur's is round his neck on a string.
- Arthur remembers one thing at a time: ask him, or put one on and he remembers the next. Go straight to a clock and it is only the clock that you hear from. The line at the bottom points at the nearest that is left, then at the railcar for the one down the line, and then says to tell Arthur.
- Much Rattling's is one over, and never one of the nine. Nobody is asked for a clock that there is no way to: Arthur sees to it, and does not say how.
- "That'll do" ends it whenever you like. **Miss one, and it is an hour out until the last Sunday in October**, standing where it was with a label on, and whoever lives with it has something to say.
- When it is over, the list turns up. It has been in one of four places.

### April. The Egg Hunt (Saturday, high street and garden, 10 until 1)

**You hide, they look.** Marta runs it, because she would like an hour with a book. Built.

- Twelve eggs. Six are what you printed: bright, clear (harder to see anywhere) or bouncy (they move on to the next place while nobody is looking). The rest are the ends of three spools: shiny ones are easier anywhere, wooden ones vanish next to wood, and glowing ones give themselves away in the dark. If you print none, Joyce lends you six bright ones, in the drawer.
- Thirty places, and each says what sort of place it is and how hard that egg would be to see there. On top of Arthur, under the cat, down the telescope.
- **Each of the three has told you where they will look:** up high, down low, inside things or by some food. It is somewhere else next year. Anybody sees an easy one, so whoever goes first has all of those.
- Then Wren, Bea and Kit go looking, one after another, and you watch them walk past it. Mrs Lall looks instead of Bea until there is a way to Much Rattling. Skip to the end whenever you like. Until you let them go, any egg can be taken back and put somewhere better.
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
- One that is cut short ends as it went, whether that was B, the app, or closing time, and can be neither done again nor made worse.
- For each game: a best result can be reached, the way with no timing can reach it too, and the worst result still ends kindly.
- Mending Morning: each of the 20 broken things points at one kind of break and one plastic.
- The Long Table can always be levelled with the rings there are. The gull is where the jug would stop, and nothing is said about the row that is not so.
- The Regatta: every kind of water has a hull that does best, and none of the three is best on all of them.
- The Marrow Show: the two that were helped can always be found from the numbers, and never anybody else. Fitz is always second.
- Waking the Trees: a beat is heard for what it was at any speed, and the other two there are to point at are plainly not it.
- The Pancake Race: somebody who walks and thinks can always come second, with either grip, and nobody can come first.
- The Clocks: each can always be put on after getting everything wrong first, and a missed one is out until October and not after.
- The Egg Hunt: somebody who listens to all three always finds a way for each of them to have some, whatever is in the box, and one is always left.
- A lantern is the same after closing the app.
- Bonfire Night always has an order with all five things in it that people asked for.
- On the Longest Night every person has a line, for a player who did everything and one who did almost nothing, and it is only ever about something they did.
- Christmas dinner has five crackers with five people who are really there, and none of last year's jokes this year.
- Two big days in one weekend are both news, and both have something to print.
- Day 85 is May, and nothing in the save is undone.

## Done when

You can tell the month, or the one next to it, from a screenshot with the words covered up, in every outdoor place.

**Done, 28 December 2026.** Twelve outdoor places in all twelve months, on a Wednesday at one in the afternoon, with every word outside the picture hidden and the months shuffled. All 144 were named right. Two things to know: it was Claude looking and not a person, and the twelve pictures of a place were side by side, which makes it easier than one alone.
