# Step 3: the bench

Status: building
Size: large
Priority: 4
Summary: Printing becomes something you play. The first layer on the high street, the fit in the harbour, neat jobs, mistakes you can see, and prints that grow a layer at a time.

## Why

A repair has one decision in it, and 58 of the 60 clues name the right plastic outright. Everything interesting about 3D printing happens off screen.

## How a job goes

Ask, measure, decide, print, fit. "Decide" is the plastic, as now, and up to two skills. A part says which in `skills`. **The first time a part needs a skill you have not met, three lines teach it** (Dov for the fit, Pat for the first layer) and the page opens with the right answer already lit.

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

## The fit

After the last size is written down, the measuring page asks one more thing: **"How much room should it have?"** Five stops, from none to 0.4 mm, with the part and the hole drawn close up and the gap between them.

| The job | Right | Clue sounds like |
| --- | --- | --- |
| It pushes on and stays | 0.1 | "Once it's on, I never want to see it again" |
| It comes on and off | 0.2 | "Off every night to be washed" |
| It turns | 0.3 | "Round and round, all day" |

- One stop out works, and says nothing. Two or more out is a mistake you can see: too tight goes on with a mallet and squeaks, too loose rattles.
- **"Print a test ring"**: one print of plastic and 15 minutes, and every stop that is two or more out is crossed off.
- Each fit repair gets a second clue saying which of the three it is. `check` tests that the words point at one.

## The first layer

A line of plastic is going down on a bed that is not quite flat. **Hold to lower the nozzle, let go to raise it, and keep the line the right thickness.** About eight seconds.

- The bed's shape is five heights from the printer and the day, so it is the same if you try again.
- In the band for 70% or more is neat. Under 40% comes out as a small, funny nest: the print is lost, the plastic with it, and you start another. Between the two is fine.
- **"Do the corners instead"** is always on the page: four corners, a slip of paper under each, slide each knob until the paper just drags. No timing, and as good a result.
- **"Just print it"** is always there too. It is fine, and never neat.
- It only comes up for the repairs above, for later jobs marked for it, and for the first print on a printer you have just bought.

## Neat jobs

A job is neat when the plastic and every skill in it were right.

- It pays a quarter more, the hook on the pegboard turns brass, and the person says so.
- It adds one to each skill it used. **At 4 the page starts showing where the right answer is near. At 8 it has a "The usual way" button.**
- A job that was not neat can be printed again whenever you like. It pays nothing and the hook turns brass.

## Mistakes you can see

Nobody is cross, nothing shuts, and it always counts as mended.

| What went wrong | What you see | When |
| --- | --- | --- |
| Plastic | It droops | The next morning. It gives way after 2 to 4 days, where it was 5 to 9 |
| Too tight | It squeaks, and there is a mallet beside it | At once |
| Too loose | It rattles | At once |
| Wrong way up (step 5) | It snaps the first time it is used, and is tied up with string | At once |
| Not quite the shape (step 5) | A bit sticks out | At once |

Five effects drawn once in `world/cracked.ts` and used for every part: droop, squeak, rattle, string, sticking out. Each repair needs one new line for each thing that can go wrong with it.

## Prints that grow

- On the printer's page and in the room, a running print is drawn up to how far it has got, a row at a time.
- Picking it up plays the whole print in a second and a half, like a time lapse. "Steady lights" shows it finished.

## Making room for six skills

- `core/src/bench/`: one file a skill, all with the same three functions: `begin`, `move`, `result`. `result` is `neat`, `fine` or one of the mistakes.
- `app/src/pages/BenchPanel.tsx`: one page for all of them, with the picture on the mat and the choices beside it, laid out like measuring. It takes the whole screen, so there are no floating buttons under your thumbs.
- "Steady hands" in Settings always opens the way with no timing.

## Tests

- The four house repairs go from asking to fitted with exactly the presses they take today.
- For each of the three kinds of fit: the right stop is neat, one out is fine, two out is the right mistake.
- A test ring costs one print and 15 minutes, and never crosses off the right answer.
- The same printer on the same day has the same bed.
- 70% is neat, 69% is fine, 39% is a nest, and a nest never loses the job.
- The corners can be neat without a clock being read.
- A wrong plastic droops the next morning, and gives way between two and four days later.
- Four neat jobs turn the hint on, eight the button, and the button is always neat.

## Done when

Somebody who has played the high street gets to the harbour and says what is different about it without being asked.
