# Deeper Than Dave

Dig a hole in your back garden that never has to end, while Dave next door digs one slightly deeper. Made with [Godot](https://godotengine.org) 4.7.2. Everything stays on the phone: no account, no server, no network.

```
game/     the Godot project
  main.gd   joins it all up: garden, ride, hole, screens and saves
  rules/    finds, prices, rooms, Dave, the noticeboard and saving. Plain sums, no pictures
  ground/   the earth itself: the numbers for what's been dug, and turning them into something to look at
  dig/      him getting about, where each spadeful goes, the rope and bucket, both views
  man/      him and Dave: their parts and how they move
  garden/   the back garden
  rooms/    how each place underground looks
  look/     the light, the clay look, and keeping it smooth
  screens/  the words and buttons
  sound/    what plays when, and the sounds
  tests/    checks on all of the above
  robot/    plays the game by itself, to time it and to take pictures
  art/      made by the scripts below. Don't edit these by hand
art/      the scripts that make the models, pictures and sounds
```

How it feels in the hand is in `dig/feel.gd`. Every price and speed is in `rules/config.gd`.

## Run it

Open `game/project.godot` in Godot 4.7.2 and press play. A mouse click counts as a thumb.

## Test it

From `game/`:

```bash
godot --headless --path . --import                                    # once, and after new art or a new script
godot --headless --fixed-fps 60 --path . tests/run.tscn               # everything
godot --headless --fixed-fps 60 --path . tests/run.tscn -- part=1/4   # a quarter of them, to run four side by side
godot --headless --fixed-fps 60 --path . tests/run.tscn -- walk finds # just these
```

`pnpm review` and CI don't run these, because they need Godot.

After changing a price, or how he digs, let the robot play for a while. It prints what happened when, and says `STUCK` if he couldn't get to something:

```bash
godot --headless --path . robot/play.tscn -- minutes=30 seed=7                                   # from the lawn
godot --headless --path . robot/play.tscn -- minutes=30 deep=500 spade=20 bucket=18 lamp=16 winch=15
```

To look at every screen, `robot/walk.tscn` plays the real game and takes pictures:

```bash
xvfb-run -a godot --path . --fixed-fps 30 robot/walk.tscn -- out=/tmp/walk [deep=38] [only=dig,shed]
```

`robot/room_shot.tscn`, `man_shot`, `ground_shot` and `garden_shot` each take pictures of one thing.

## Make the art again

The scripts need Python with `bpy` (Blender), `numpy`, `scipy`, `pillow` and, for sounds, `ffmpeg`. From `art/`:

```bash
python earth.py                    # the ground
python people.py                   # him and Dave
python finds.py [name ...]         # what's buried
python rooms.py [name ...]         # the places underground
python walls.py && python winches.py
python garden.py lawn|cut|strip    # the garden, a few minutes each
python brand.py logo|icon|both
python sounds.py [name ...]
```

The models land in `art/build/`. `robot/pack_models.gd` turns them into Godot's own:

```bash
cd ../game && godot --headless --path . -s robot/pack_models.gd
```

## Build an APK

Godot needs its Android export templates, the Android build tools and a debug key ([Godot's guide](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html)). From `game/`:

```bash
godot --headless --path . --export-debug "Android" ../../../playtest/deeper-than-dave-playtest.apk
```

"Android emulator" is the same game for an emulator on a desktop computer. Open every build on one before handing it over.
