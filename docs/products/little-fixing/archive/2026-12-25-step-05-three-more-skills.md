# Step 5: three more skills

Status: built
Size: large
Priority: 6
Summary: Which way up on the pier, no hole to measure at the station, and things that move at the works. Then the lens gear, which uses everything.

All three are pages on the bench from step 3: `begin`, `move`, `result`. Build one, play it, then build the next.

The rules, drawings, boards, makers and words are in `core/src/bench/`. The pages are in `app/src/features/bench/`, a folder for each: `way`, `shape` and `gears`. How they are made is at the end, under "The pages".

## Which way up (the pier)

A print is a stack of thin layers. Pull along them and it holds. Pull them apart and it snaps.

You see the part from the side, with an arrow for how it gets pulled, and three ways to lay it: **flat, on its side, upright**. The layers are drawn across it as you turn it, with a finger or with a button for each way.

- Layers pulled apart: it snaps the first time it is used.
- Strong but it overhangs, so it needs props: fine. It takes a third longer, and you peel the props off. The props are drawn as soon as you lay it down, so only the pulling is left to think about.
- Strong with no props: neat. There is always exactly one.
- **"Bend one and see"**: a free test. The one on the mat bends, and it holds or goes ping. A part that has not been tried can still be agreed to.

Each part has two facts, by its own length, width and height. The third is the answer.

| Repair | Pulled along its | Needs props when standing on its | So lay it |
| --- | --- | --- | --- |
| Claw finger | length | width | flat |
| Ghost train jaw | height | length | on its side |
| Candyfloss guard | width | length | flat |
| Helter skelter hooks | length | height | on its side |
| Stall pegs | length | width | flat |
| Signal lever cap | height | width | upright |
| Works door crank | length | height | on its side |

"Flat" has its height pointing up, "on its side" its width, "upright" its length. ("Standing up" did not fit on a button at 320 points wide.)

## No hole to measure (the station)

The old part is gone, so the callipers are no use. You draw the new one on a grid of 10 by 10 squares, from one of three clues.

| Clue | What you do | Repairs |
| --- | --- | --- |
| The other half | Half is still there, and cannot be rubbed out. Fill in the squares that match it, like a mirror. Later on (the shutter dog) it is turned right round instead | Guard's whistle, suitcase wheel, pattern drawer pulls |
| An old photograph | Five squares by five. A ticket in it is 2 squares across, and a real one is 4, so everything is twice as big | Ticket machine gear |
| A smudged drawing | The lengths are written on, one after another, with the length of the whole. One has gone, and the others leave it | Model train coupling |

The drawings for later steps are done too: landing lamp, HELLO letter, organ card, shutter dog, loom, picnic box latch and code wheel. So is the corner of the big drawing for the lens gear.

- Every square right is neat. One or two wrong is fine. More, and a bit sticks out.
- A smudged drawing and a photograph give the sizes, and not where on the paper to begin, so one that is right is right wherever on the paper you drew it. The half that is left is on the paper already, so the rest of it goes in one place only.
- "Hold it up" lays your drawing over the hole and shows how many squares are wrong, not which. Free, as often as you like.
- The words for a screen reader give each row as numbers: "Row 3: squares 2 to 4 are there."
- Drawings live in `core/src/bench/shapes.ts` as rows of dots and hashes, so they can be read in a review. `check` works each one out again from its clue and nothing else.
- You draw from one corner to another, so a whole block of squares is one stroke with a thumb and two presses with a keyboard.
- A drawing you shut the page on is still on the bench when you come back to it, for as long as the game is open. "Start again" is beside "Hold it up", so it turns into "Put it back" until you draw something else.

## Things that move (the works)

A board of pegs with one gear that turns and one that ought to. Put gears from the tray on the pegs so that it does, **the right way round**.

- Two gears mesh when they just touch. Too close and they will not go on. Two that turn each other the same way jam.
- Press "Turn it" and watch. It stops at the one that is stuck, and that one shakes.
- Turning the wrong way round is allowed, and the thing it belongs to works backwards: the airer goes up when you pull down. It is remembered as a mistake you can see, like one that sticks out: whoever is there is told as it goes in, it has a line of its own to look at, and the belt, the dome’s wheel, the light and the second drum of the music box really do go the other way. The right way round is neat.
- "Show me one" puts one right gear on. It is then fine, and not neat.

### The boards

Pegs are on a grid 9 across and 5 down. A gear is written `across,down,size`, and its size is how many squares it is from the middle to the teeth. Each board below was made and solved by a script, which is now `core/src/bench/board-maker.ts`: **one right answer that turns it the right way, no shorter one, and at least one other that turns it backwards**. Draw three squares of space round the grid, because the big gears stick out.

| Board | Turns | Must turn | Way | Free pegs | Tray | Answer |
| --- | --- | --- | --- | --- | --- | --- |
| Belt roller | 2,1,2 | 7,1,1 | other | 2,5 4,3 5,1 7,3 7,5 | 1 2 3 3 | 2,5,2 7,5,3 |
| Clothes airer (house) | 1,5,1 | 6,1,2 | other | 1,1 3,1 4,5 7,5 9,5 | 2 3 3 3 | 4,5,2 9,5,3 |
| Mrs Lall's second tune (side quest) | 1,2,2 | 5,5,1 | other | 1,5 3,5 5,2 7,5 8,2 | 1 1 2 2 | 1,5,1 3,5,1 |
| Sluice handle (Nether Creak) | 1,1,2 | 8,5,3 | other | 1,5 4,5 5,1 5,3 9,2 | 1 2 2 3 | 1,5,2 4,5,1 |
| Butter churn (Nether Creak) | 1,5,2 | 4,1,1 | other | 1,1 3,2 5,5 6,3 8,1 | 1 2 3 3 | 5,5,2 8,1,3 |
| Dome wheel | 2,5,2 | 9,5,1 | same | 1,3 2,1 5,3 5,5 7,1 7,5 | 1 1 2 3 | 2,1,2 7,1,3 7,5,1 |
| Ferry winder (Nether Creak) | 1,2,1 | 6,5,1 | same | 4,2 4,5 6,1 6,3 8,2 8,5 | 1 1 2 2 | 4,2,2 8,2,2 8,5,1 |
| Loom (Nether Creak) | 1,3,1 | 7,5,1 | same | 1,1 1,5 4,1 4,5 6,1 6,3 | 1 1 2 2 | 1,1,1 4,1,2 4,5,2 |
| Ski lift gate (Great Wobbling) | 2,3,2 | 8,5,2 | same | 1,5 5,1 5,3 5,5 8,1 9,2 | 1 1 2 2 | 5,3,1 5,1,1 8,1,2 |
| Shutter handle (The Other Light) | 2,5,1 | 9,2,1 | same | 2,1 2,2 6,2 6,4 8,4 9,4 | 1 1 2 2 3 | 2,1,3 6,4,2 9,4,1 |
| Lens gear, seventh piece | 2,1,2 | 9,5,1 | same | 2,4 5,1 5,4 6,5 7,1 9,1 | 1 1 2 3 | 2,4,1 5,4,2 9,1,3 |
| The mill wheel (Nether Creak) | 2,4,2 | 9,4,1 | other | 2,1 4,1 6,1 6,4 8,5 9,1 | 1 1 1 2 2 | 2,1,1 4,1,1 6,1,1 9,1,2 |
| The cable car (Great Wobbling) | 1,1,1 | 9,3,1 | other | 1,5 6,1 6,3 6,5 9,1 9,5 | 1 2 2 3 3 | 1,5,3 6,5,2 6,1,2 9,1,1 |

`check` solves every board again and fails if one has no answer, more than one, or a shorter one.

**New ones for the puzzle of the day** (step 10): `makeBoard(seed)` and `makeDrawing(seed)`. The same seed gives the same puzzle on every phone, always with one right answer. A board takes under a hundredth of a second.

## The lens gear

Eight pieces, carried up by eight people. Each piece uses one thing you have learnt. The words said on the way up do not change.

| Piece | Uses |
| --- | --- |
| 1 | The plastic, like the first morning |
| 2 | The first layer |
| 3 | The fit |
| 4 | Filling the plate: the middle, 4 by 4 by 2, and seven teeth, 3 by 2 by 2, on the large plate |
| 5 | Which way up: pulled along its width, props on its height, so it stands up |
| 6 | No hole to measure: the corner of the drawing that never turned up |
| 7 | Things that move |
| 8 | Nothing. You just put it in |

They are `eachPiece` on the lens gear in `village.json`, and `asksFor` says what the next one is down for. No skill comes up twice, so the way up, the drawing and the board of pegs are written with the part in `village.json`, as they are for anybody else's.

## The pages

How a skill's page joins the bench is written at the top of `app/src/features/bench/skill-page.ts`. All three are drawn on the mat by `MatCanvas`, with real buttons laid over the drawing, so a keyboard and a screen reader use the same thing a finger does. `fingers.ts` has what the pages where you drag have in common.

| | Which way up | No hole to measure | Things that move |
| --- | --- | --- | --- |
| The skill | `waySkill` in `way.ts` | `shapeSkill` in `shape.ts` | `gearsSkill` in `gears.ts` |
| A finger | Turns it. Let go, and it settles on the nearest way | Fills from one corner to another, or rubs out if the first square was full | Drags a gear from the tray or a peg. It rides above your thumb |
| A keyboard | A button for each way | The arrow keys, and press one corner and then the other | Press a gear, then a peg. Escape puts it back, wherever on the page you have got to |
| The free help | "Bend one and see". What came of it stays under the name: holds, snaps, or props | "Hold it up" | "Turn it", and "Show me one" for one right gear |
| Lit the first time | The right way, `litLays` | Every square to change, `litSquares` | One gear and its peg, `litPegs` |
| For a screen reader | `layAloud`, `bentAloud` | `clueAloud`, `rowAloud`, `wrongAloud` | `boardAloud`, `pegAloud`, `touchingAloud`, `tooCloseAloud`, `turningAloud` |
| With "Steady lights" on | It is there at once, and bending shows how it ended | Nothing moves by itself | It shows which way each one went, or the one that is stuck |
| On a small screen | The names of the ways get smaller | The clue is drawn with less in it, so a square is never under 16 points | Every peg takes a press from anywhere nearer to it than to the next |

What there is to see afterwards:

- **Snapped** is tied up with string, and **sticking out** has a bit sticking out, as they were in step 3.
- Whatever it is, on the lens gear it is drawn on the front of the ring, because there is a lens in the middle of it.
- **Backwards** has an arrow that turns back, a small noise of its own, and goes the other way where it can be seen going at all.
- **Neat** has its brass hook on the pegboard, as before.
- **Props**: a print that had them remembers it until you pick it up, and then you peel them off.

A part that comes in later names the skill in its JSON, with its way, its drawing or its board, and has a line for each thing that can go wrong in `core/src/story/mistakes` (in its village's `bench.ts`, for one down the line). A board also has a line in `backwards.ts` there, said once as it goes in, and a part with a way up has a model in `app/src/features/bench/way/models.ts`. The side quests and Much Rattling are done: the letters, the card, the second drum, the owl box, the sledge and the shop sign. A gear that turns something you can see should use `turnsWith` in `app/src/world/places/backwards.ts`.

## Tests

- For each of the 7 repairs: one way is neat, one is fine, one snaps.
- A repair tied up with string still counts as mended, and opens whatever it opened.
- A drawing with every square right is neat, two wrong is fine, three wrong sticks out.
- "Hold it up" gives the right count and never says which squares.
- Each smudged number can be worked out from the ones you can see.
- Every board has one right answer, no shorter one, and one that turns it backwards.
- Two gears that are too close are refused. Three in a ring jam, and the page points at one of the three.
- Each piece of the lens gear asks for its own skill, and the eighth asks for nothing.
- Somebody who never used a skill can still finish: each page has a way to the end with no neat jobs behind it.
- Each page can be played from one end to the other with a finger, with a keyboard, and read out.
- A thing that goes backwards goes backwards in the village.

## Done when

Each skill has been played on a phone by somebody who has never used a 3D printer, and they could say afterwards why the thing broke.
