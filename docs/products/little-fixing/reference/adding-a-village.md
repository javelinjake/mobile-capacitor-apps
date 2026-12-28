# Adding a village down the line

Summary: The files a new village needs, in the order to write them, and the one command that says what is still missing.

Much Rattling was the first, and the frame for the others was built with it ([step 8](../changes/2026-12-25-step-08-three-villages.md)). Nether Creak was the second and Great Wobbling the third, and this page was put right from building them. Copy how they are done. Nothing in the railcar, the map, the pegboard or the robots has to change for a new village: each one is data, words and pictures in files of its own, and a line in each list. What does need the rules is a reward nobody has had before, and anything you can do there that you can do nowhere else.

All paths are under `apps/little-fixing/`. `<id>` is the village's name in the code, such as `much-rattling`.

## What is missing

```bash
pnpm --filter @ld/little-fixing-core check
```

Start with step 1 and 2 below, then run it. It reads every village in `villages.json` and prints a line for each thing that is not there yet: a job with no words, a room with no map, a person with no voice, a picture nobody has drawn. When it has nothing to say about your village, it is complete. TypeScript finds the lists that have no line for it.

The check only proves that everything is there. The tests at the end prove that it works, and only looking at it proves that it is any good.

## The rules (`core/src`)

| | File | What goes in it |
| --- | --- | --- |
| 1 | `rules/id-types.ts` | The id in `VillageId`, and a row of three people in `VillagePerson`. `SetId` has it already. |
| 2 | `rules/villages.json` | A block: the first day (`from`), three rooms, three people, the three lists of jobs, how many of the six are on the go at a time (`jobsAtOnce`), how many open the side quest, and what it `gives`. The six come up in the order they are written: put one from each of the three people first, and small ones, so that somebody with a travelling printer mends something on the first visit. `gives.design` is one of the drawings in `rules/designs.json`, where somebody at home would love one. `check` tells you if nothing gives you one, or nobody would love it. |
| 3 | `rules/parts/<id>.json`, and a line in `rules/parts/index.ts` | The eleven jobs. Ordinary parts, each with `set` and `area` both the village's id, `number` 1 to 11, and `skills`, `fit`, `way`, `gears` from the plan's table. The clue has to point at one plastic, and any job with a `fit` needs a `fitClue`, which points at how tight without naming it. `suitsFit` reads the clue for words such as “turns” and must find one kind only. The clue about the plastic is read the same way: it knows “gear”, so say “every gear”, not “gears”. The six have `"findAfter": []`, so you can take them on by looking at them. The other five have none: the story turns on them, and somebody has to ask. |
| | `bench/shapes.ts` and `bench/boards.ts` | A drawing for each job with a `shape`, and a board of pegs for each with `gears`. The ones in the plan are in there already. `check` solves them. |
| 4 | `places/types.ts` | A row of three rooms in `RoomId`. |
| 5 | `places/villages/<id>.ts`, and two lines in `places/villages/index.ts` | The three maps, and where everybody is by the time of day. |
| 6 | `story/villages/<id>/`, and a line in `story/villages/index.ts` | `index.ts` (what is known about it, and `gift`: a hint about what it gives you, and then what it was, for its page in the notebook), `parts.ts` (the words for each job), `bench.ts` (for each job, what every mistake it can show looks like and what is said about it, and a line when it is neat; for a job with `gears`, `backwards` is one of them, and its board has a line in `story/mistakes/backwards.ts`), `people.ts` (idle lines, and a line each from Bex, Arthur and Pat), `scenes.ts`, `finale.ts`, and `customers.ts` if it gives you a stall: somebody of each of the four kinds at least, with a `kind`, how they stand, and words `check` can place. |
| | `places/party.ts` and `story/party.ts` | Where the three of them stand at the housewarming, and what each says. TypeScript asks for both. |
| 7 | `story/railcar.ts` | If you like, something Arthur says on the way there, before and after. |
| 8 | `simulate/distances.json` | How far apart things are, for the pretend players: `halt-<id>`, `bench-<id>`, and `part-<job>` for all eleven. |

### Names the frame looks for

- **The first room** is outdoors and has the village's own id. The railcar stops there, the travelling printer plugs in there, and the area is called the same.
- In that room: a thing whose use is `{ kind: 'railcar' }`, one that is `{ kind: 'bench', bench: '<id>' }`, one that is `{ kind: 'stall', village: '<id>' }` if there is a stall, and an entrance called `off-the-railcar`.
- **`by-<job>`** is the spot where whoever wants it stands to watch it go in. On dry land, beside the thing and never in front of it: a tap on somebody is a word with them, and the part could never be fitted.
- **`counters`** on a room are the tiles of a counter somebody stands behind. Whoever is there can be talked to over it, from in front. Leave it out and you have to walk round to them.
- **`arriving-<id>`** is the first scene. It is how anything knows that you have been there.
- **`scene-<scene>`**, `scene-<scene>-2` and so on are where its cast stands, in the scene's first room.
- **`leads`** is what the line at the bottom says while a scene waits for you to walk up to it, and every scene with a `cast` after the first needs one. A scene outdoors starts only when you are four tiles away, and you could get back on the railcar without it. The same words are on the railcar's page and the map.
- One scene `opens` `{ kind: 'finale', village: '<id>' }`. It plays when the eleventh is in and you are next outdoors there.

## The pictures and the sound (`app/src`)

| | File | What goes in it |
| --- | --- | --- |
| 9 | `world/art/people/cast/villages/<id>.ts`, and a line in its `index.ts` | The three figures, from the same kit as everybody else. No two people in the game may look alike from behind. |
| 10 | `world/art/villages/<id>/` | The painting. Keep the numbers two files need in a `layout.ts` that imports nothing from Phaser, so a test can read it. A colour written as `#8FD6CC` belongs in here: ESLint refuses one in `features`, so the map strip, the stall and the last scene take theirs from this folder. |
| 11 | `world/places/villages/<id>/`, and a line in its `index.ts` | The three rooms as the camera sees them. Every job is a sprite with `part`, and looks different once it is mended. One with gears takes its turns from `turnsWith` in `world/places/backwards.ts`, so that it goes the wrong way when they do. |
| 12 | `world/art/icons/villages/<id>.ts`, and a line | An icon for each job, twelve letters by twelve. |
| 13 | `features/measuring/villages/<id>.ts`, and a line | What the callipers close on, for every size: `'<job> <size>'`. |
| | `features/bench/way/models.ts` | A small model, in blocks, of each job with a `way`. It is what you turn over on the mat. |
| 14 | `features/notebook/villages/<id>.ts`, and a line | The village on the map's strip of railway, about 60 dots tall. |
| 15 | `features/finale/villages/<id>.ts`, and a line | The last scene: a picture for every `shot` the story names, what is in it for somebody who cannot see it, and what is heard. |
| 16 | `lib/sound/villages/<id>.ts`, and two lines | A voice for each person (nobody shares a note, Wren’s is the highest, and every one from 38 up to that is taken), the tune (no two share a key or a tempo, it quotes four notes of the organ’s melody, and it takes over 45 seconds to come round: all twelve keys are taken now, so a fourth village has to share one, and `tunes.spec.ts` has to say with whom), what it sounds like to stand there, and what each room has for a roof, for the rain. |
| 17 | `world/months/villages/<id>.ts`, and a line in its `index.ts` | The year: two things at least for the first room in every month but May, a jug for every home and shop, a lamp post at both ends of any string of bunting or lights, what is only painted green (`kept`), and what no snow lies on (`sheltered`). |
| 18 | `features/making/words.ts` | What the travelling printer is beside, in `BY_BENCH`. |
| 19 | `features/board/villages/<id>.ts`, a line in its `index.ts`, and a line in `stall-words.ts` | Only if it gives you a stall: the picture of it, and what is in the picture. |
| 20 | `game/villages/<id>.ts`, and a line in its `index.ts` | Only if the place makes a noise by itself, as the trains do. |

If you can do something there that takes a while and is not a page, as crossing the pond is, look at `game/crossing.ts`: `Outcome` says that it starts, the session runs it, `Moment` tells the pictures how far it has got, and `isCrossing` keeps scenes from starting until it is over. A `core` rule decides whether it can start, and where you count as being from then on, so that a game put away half way is a good one.

A door can be a ride instead: give it `rides: 'up' | 'down'` and `game/cable-car.ts` takes it from there. It is a door like any other to the map, the footprints and the pretend players, so nothing else has to know. While it lasts the session counts it as `isOn`, which keeps you from walking, pressing A or starting a scene.

Something that depends on where you are standing, as the lean does, belongs in the save as one plain word (`leans`), worked out by a rule from the room and the tile (`leansWith`). The session asks it before every picture. A thing whose place depends on it is several things with a `when`, one for each place, as the workbench at Great Wobbling is. How it gets from one to the other is only a picture: `Moment.lean` has every step in between.

`features/finale/set-room.ts` sets one of your real rooms for the last scene, with a camera that moves and people put where you like.

Paint everything in the colours it has on a dry day in May. The game changes grass, leaves, soil, water and sky for the other months by themselves, as long as they are the colours in `MAYS` (`world/art/kit/months.ts`); a green that is not on that list stays the same all year. Snow lies on every sprite outdoors, but painted ground has to ask for it: `snowAlong` for the top of a wall, `snowOnRoof` and `snowOnSpire` for a roof. Paint what is seen through a window or an arch with `outThere`. Nothing the month brings may stand where anybody can walk, and a test looks.

A sprite that `isLit` is drawn over everything, whatever stands in front of it. Light that lies on the ground is an ordinary `floor` sprite with `alpha: ({ lamps }) => lamps`, and light that goes behind something has to leave that part out. `trainLight` in Much Rattling's `trains.ts` does both.

Moving water is a `floor` sprite over the painted ground, so whatever stands in it, such as a bridge or a landing stage, has to be painted in the water's picture as well. `crossings.ts` in Nether Creak does.

Things that only change once the big job is done should all ask one rule, as `isMillTurning` is, and not each look at the part: they have to change together, and not before the last scene has shown it.

## What a village gives you

`gives.reward` goes into `save.rewards` and `gives.design` into `save.designs`, once, when all eleven are put right: in, and made of what they should be. That is `rewarded` in `rules/sets.ts`, which does the same for every place at home. Your last scene waits for `isAllPutRight` as well, so nobody is thanked for something that is drooping. A stall works from `villages.json` alone. Anything else is one function in the rules that asks `save.rewards.includes('<reward>')`, in the one place that number is worked out. `rules/mill-power.ts` is one that the player also chooses something about, with a field of its own in the save. How long the railcar takes is `rideTakes(save)`, and nobody else may read the number.

## How it goes, whichever village it is

- The railcar comes out the morning after the ticket machine gear is in, and not before the first village's first day. It goes out from eight until six. Home, it always goes. Nodding off anywhere wakes you up at home.
- Three of the six jobs are there for you at a time, and another comes up as each is mended. Looking into a fourth says that it can wait. Four of them open the side quest, whose three come one after another. The last of those opens the two big ones together. `isItsTurn` and `whatIsNext` say so, and nothing else decides it.
- People in a village ask again the same morning. At home they leave it one, two or three mornings, but nobody rides for an hour to be told to come back. None of them ever names a day either, so nobody there stops you sleeping in. Your table there does, on its day, for as long as there is something to put on it and time to get to it.
- A village’s jobs are like any others at the bench and on the pegboard: they can go in wrong, show it, and be done again for a brass hook.
- `village.parts` is the sixty at home and never grows. `everyPart(village)` is those and all the extras. The ending, the pegboard's sixty and the count at home use the first. Anything about one part uses the second.
- The parts from a village cannot be printed again to sell.
- The line at the bottom sees to this side of the line first, and never sends you to the other when nothing goes there (`play/down-the-line.ts`).
- A print can be left on the village's workbench and is there next time. `BENCHES` in `rules/printing.ts` has a bench for every row in `villages.json`, and a save that names any other will not open.
- The last scene counts as seen only when its page is closed, so an app that closes in the middle plays it again.

## Then

1. Look at it. Every room before and after, upright and sideways, by day and after dark, in October, January, April and snow, with "Steady lights" on and off. Watch the last scene to the end.
   To look at a village half way through, make a save with `saveWith` from `core/tests/save-with.ts`. “Everything mended” is `village.parts` and `village.extras`, since the first is only the sixty at home.
2. Run the core tests and the app's unit tests. Most of them go over every village by themselves: the words, the maps, the icons, the measuring, the figures, the finale and the cracked parts. The robot in `exploring.spec.ts` rides there and finishes it, and so do two of the pretend players in `simulate`. Some tests in `core` have a list or a count written out that a new village adds its jobs to: `bench`, `bench-more`, `way`, `gears`, `shape`, `mistakes` and `quests-at-the-bench`, and `story` has a list of scenes that are over by the end. `backwards.spec.ts` in the app has everything that gears turn. `villageSave(id)` in `app/tests/unit/down-the-line.ts` is a save for any village.
3. Put it on the Playtest page: arriving, whatever only this place has, and the last job. `apps/little-fixing/app/README.md` says how. Skip to each one and read the line at the bottom, which is a quick way to find something that only goes wrong with more than one village.
4. Have its three people over for the Longest Night, once their last scene is done: a row each in `rules/big-days/longest-night.json` for the street and for the observatory, and their words in `story/big-days/longest-night-says.ts` and `longest-night.ts`. The lamps beside what you mended come by themselves.
5. Write tests for anything only this village does, as `trains-over.spec.ts` is for the trains.
6. Run `pnpm --filter @ld/little-fixing-core simulate` and see how long the village takes, and that nobody who stays at home finishes any later.
