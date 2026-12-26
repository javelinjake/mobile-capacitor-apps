# Step 3: the bench

Status: built
Size: large
Priority: 4
Summary: Printing becomes something you play. The first layer on the high street, the fit in the harbour, neat jobs, mistakes you can see, and prints that grow a layer at a time.

## Why

A repair has one decision in it, and 58 of the 60 clues name the right plastic outright. Everything interesting about 3D printing happens off screen.

## How a job goes

Ask, measure, decide, print, fit. "Decide" is the plastic, as now, and up to two skills. A part says which in `skills`. **The first time a part needs a skill you have not met, three lines teach it** (Dov for the fit, Pat for the first layer, Joyce for filling the plate, Mr Cole for which way up, Arthur for no hole to measure and Tomasz for things that move) and the page opens with the right answer already lit.

| Skill | Repairs that use it |
| --- | --- |
| None, as now | Gate handle, printer feet, shelf pegs, shower bracket, radio knob, digger wheel, washing machine foot, music box key, cup hooks, steam tap knob, parcel scale feet, vent clips, net floats, fog bell pad, lantern clips, coin scoop, hive roof catch, lighthouse door handle |
| First layer | Letterbox flap, missing F, tram lever, big wheel gear, marrow cradle, station clock hand, dodgem corner, works door crank, dome wheel |
| The fit | Hatch catch, crane switch, fender plugs, tide clock hand, reel handle, salt shaker lid, queue post tops, big wheel gear, hose joint, water butt tap, seed drill wheel, ghost train jaw, bench end caps, skylight catch, canteen urn tap, telescope focus knob, walking stick foot |
| Filling the plate (step 4) | Hive spacers, scarecrow's hand, hook a duck rings, fair organ keys, star map pins |
| Which way up (step 5) | Claw finger, ghost train jaw, candyfloss guard, helter skelter hooks, stall pegs, signal lever cap, works door crank |
| No hole to measure (step 5) | Guard's whistle, ticket machine gear, suitcase wheel, model train coupling, pattern drawer pulls |
| Things that move (step 5) | Belt roller, dome wheel |

The lens gear uses one skill for each of its eight pieces: step 5 says which. **The lighthouse door handle has none, on purpose.** It is the gate handle again.

### When it comes up

Always at the same moment, so it is never a surprise.

| Moment | What is asked |
| --- | --- |
| The last size is written down | The fit |
| The printer's page, before you say go | Which way up, no hole to measure, filling the plate, things that move. The fit too, if you left it |
| You have chosen the plastic and said go | The first layer, on the printer it is about to go on |

- What you settle is kept in the save until the print starts, so you can shut the page and come back. Then it goes with the print, and is not asked again. The next print of the same thing asks afresh.
- **Nothing here stops a print.** Anything you did not settle counts as fine, which is never neat.
- The line at the bottom of the screen says so when something is waiting: "Decide how much room the catch needs".
- A skill whose rules are not written yet is not asked for. Adding its line to `SKILLS` in `core/src/bench/skills.ts` switches it on for every repair that names it.

## The fit

After the last size is written down, the page goes straight on to the next: **"Room for the catch"**. Same mat, same shape of page, and what whoever wants it says about how it is used. Five stops, from none to 0.4 mm, with the part and what it goes on drawn from the end and the gap between them. Choose one and the part is wiggled, so you see and hear how loose it is. Each stop says what it is like ("two pieces of paper"), and never whether it is right.

| The job | Right | Clue sounds like |
| --- | --- | --- |
| It pushes on and stays | 0.1 | "Once it's on, I never want to see it again" |
| It comes on and off | 0.2 | "Off every night to be washed" |
| It turns | 0.3 | "Round and round, all day" |

Which is which:

- **Stays:** crane switch, fender plugs, tide clock hand, queue post tops, bench end caps, walking stick foot.
- **Comes off:** reel handle, salt shaker lid, hose joint, skylight catch, telescope focus knob.
- **Turns:** hatch catch, big wheel gear, water butt tap, seed drill wheel, ghost train jaw, canteen urn tap, lens gear.

- While you are learning, and nothing is lit, the page says Dov's rule of thumb again: "A bit to stay, more to come off, more again to turn." Which of the three this one is, is the puzzle. The widest stop is never right, so nobody says "the most".
- One stop out works, and says nothing. Two or more out is a mistake you can see: too tight goes on with a mallet and squeaks, too loose rattles. Something that stays put can only be too loose: there is no stop two below 0.1.
- **"Test ring"**: one print of plastic and 15 minutes, and every stop that is two or more out is crossed off. It uses the cheapest plastic you have a print of, and is remembered, so one is enough for a part. The button is in sight on the smallest phone, either way up.
- What you made of the thing you measured is said between the callipers and this page. After the page it sounded like an answer to how much room you had left.
- Each fit repair gets a second clue saying which of the three it is. `check` tests that the words point at one.

## The first layer

Nobody is asked for one on the first day, not even on a printer they have just bought: that day has the house jobs and the high street in it, and a first layer looks after itself until the next (`fromDay` in `bench/numbers.json`).

A line of plastic is going down on a bed that is not quite flat. **Hold to lower the nozzle, let go to raise it, and keep the line the right thickness.** About eight seconds.

- The bed's shape is five heights from the printer and the day, so it is the same if you try again.
- In the band for 70% or more is neat. Under 40% comes out as a small, funny nest: the print is lost, the plastic with it, and you start another. Between the two is fine.
- **"Corners instead"** is always on the page: four corners, a slip of paper under each, and a button either way to turn each knob until the paper just drags. No timing, and as good a result.
- **"Just print it"** is always there too. It is fine, and never neat.
- You can see and hear how it is going. The line bulges as it comes out and settles, spreads when it is squashed and lies in loops when it is too high. It purrs when it is right and scrapes when it is not. The phone ticks as you press, and never while you hold.
- It says so as well: "Too low. Let go a bit." or "Too high. Hold it down.", as soon as either has gone on for a fifth of a second, and a nest says which of the two it was. The lit line is only there the first time and from the fourth neat one on, and nobody should have to know what a good first layer looks like.
- Hold on the picture, on the button, or with Z, Space or Enter. A bar under the picture fills with the good part of the line, with a mark where it sticks and a mark where it is neat.
- After a nest you are back at the printer with the same plastic picked, one press from another go.
- It only comes up for the repairs above, for later jobs marked for it, and for the first print on a printer you have just bought. That one is only for a job that asks for something already, and has fewer than two skills. A quick job or a copy to sell never asks, and does not use it up.

## Neat jobs

A job is neat when the plastic and every skill in it were right.

- It pays a quarter more, the hook on the pegboard turns brass, and the person says so. As it goes in, a ring of brass sparks goes out from it and its hook comes up, turning over in the air, with a little bell.
- A quick job, with no skill in it, gets its brass hook for the right plastic alone. It pays what it always did and nobody mentions it, so the first hour is as it was.
- The lens gear is neat when all eight pieces are.
- It adds one to each skill it used. **At 4 the page starts showing where the right answer is near. At 8 it has a "The usual way" button.**
- A job that was not neat can be printed again whenever you like. It pays nothing and the hook turns brass. The old one stays in and goes on working until the new one is in your hand. The button is on the pegboard: "Make it again, for a brass hook".

## Mistakes you can see

Nobody is cross, nothing shuts, and it always counts as mended.

| What went wrong | What you see | When |
| --- | --- | --- |
| Plastic | It droops | The next morning. It gives way after 2 to 4 days, where it was 5 to 9 |
| Too tight | It squeaks, and there is a mallet beside it | At once |
| Too loose | It rattles | At once |
| Wrong way up (step 5) | It snaps the first time it is used, and is tied up with string | At once |
| Not quite the shape (step 5) | A bit sticks out | At once |

Five effects drawn once and used for every part: droop, squeak, rattle, string, sticking out. `world/cracked.ts` says which one and when it moves, and `world/art/showing.ts` draws it. "Steady lights" keeps all five still. Each repair has one line for each thing that can go wrong with it, in `core/src/story/mistakes/`: `sixty.ts` for the repairs and `quests.ts` for the side quests. A village has its own, in `story/villages/<id>/bench.ts`. You get it as it goes in, and whenever you look at it. Whoever has it says something kind about it now and then, when they are not waiting for anything.

## Prints that grow

- On the printer's page and in the room, a running print is drawn up to how far it has got, a row at a time. Press A at a printer that is busy and its page opens to show you.
- Picking it up plays the whole print in a second and a half, like a time lapse. "Steady lights" shows it finished.

## Making room for six skills

- `core/src/bench/`: one file a skill, all with the same three functions: `begin`, `move`, `result`. `result` is `neat`, `fine`, one of the mistakes, `lost`, or nothing yet. Every number is in `numbers.json` beside them. What the pages call is in `core/src/play/bench.ts`.
- `app/src/pages/BenchPanel.tsx`: one page for all of them, with the picture on the mat and the choices beside it, laid out like measuring. It takes the whole screen, so there are no floating buttons under your thumbs. What a skill has to do to join it is written at the top of `app/src/features/bench/skill-page.ts`.
- "Steady hands" in Settings always opens the way with no timing, and there is a button for either way on the other.

## Tests

- The four house repairs go from asking to fitted with exactly the presses they take today.
- For each of the three kinds of fit: the right stop is neat, one out is fine, two out is the right mistake.
- A test ring costs one print and 15 minutes, and never crosses off the right answer.
- The same printer on the same day has the same bed.
- 70% is neat, 69% is fine, 39% is a nest, and a nest never loses the job.
- The corners can be neat without a clock being read.
- A wrong plastic droops the next morning, and gives way between two and four days later.
- Four neat jobs turn the hint on, eight the button, and the button is always neat.
- Somebody neat, somebody careless and somebody who always takes the quick way out all finish all 60.

## Done when

Somebody who has played the high street gets to the harbour and says what is different about it without being asked.
