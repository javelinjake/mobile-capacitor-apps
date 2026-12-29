# Tuppence

A seaside coin pusher, made with [Godot](https://godotengine.org) 4.7.2. Everything stays on the phone: no account, no server, no network.

```
game/     the Godot project
  rules/    machines, prices, prizes, dares, money and saving. Plain sums, no pictures
  coins/    the coins and shelves, how they move, the extras and the endings
  look/     how it's drawn: the light, the coins, the bulbs, Dad's hand, the gull
  screens/  the words and buttons
  sound/    what plays when, and the sounds
  tests/    checks on all of the above
  robot/    plays the game by itself, to time it and to take pictures
  art/      made by the scripts below. Don't edit these by hand
art/      the scripts that draw the pictures and make the sounds
```

There are five machines, and they share everything but their pictures, words and prices. Those are in `rules/machines.gd` and `art/<machine>/`. Every size and strength is in `coins/tuning.gd` and `rules/config.gd`.

## Run it

Open `game/project.godot` in Godot 4.7.2 and press play. A mouse click counts as a tap.

## Test it

From `game/`:

```bash
godot --headless --path . --import                         # once, and after new art
godot --headless --fixed-fps 60 --path . tests/run.tscn    # everything, about five minutes
godot --headless --fixed-fps 60 --path . tests/run.tscn -- part=1/3   # a third of them, to run three side by side
```

`pnpm review` and CI don't run these, because they need Godot.

After changing a price or how coins move, let the robot play a machine through. It prints how long it waited for each upgrade:

```bash
godot --headless --fixed-fps 60 --path . robot/play_through.tscn -- machine=1 seed=1 every=1.2
```

To set a machine's prices again from nothing, `robot/prices.tscn` plays it, measures what each upgrade earns, and prints what each should cost to take as long as it's meant to:

```bash
godot --headless --fixed-fps 60 --path . robot/prices.tscn -- machine=1 look=150
```

To look at any screen, `robot/walk.tscn` works through a list of things to do and takes pictures. The list of what it can do is at the top of `robot/walk.gd`:

```bash
xvfb-run -a godot --fixed-fps 60 --path . robot/walk.tscn -- machine=3 out=/tmp/cove do=0.6:start,1.5:tap:270:300,2:own:9,4:party,5:shot:cannon,5.1:quit
```

After changing the size or feel of the coins or shelves:

1. Check it still looks alive. `robot/life.tscn` taps for a minute and prints how soon coins drop, the longest wait, and how much of the pile is moving.
2. Make the opening pile again. Each seed tries a different machine; copy the one with the best score to `coins/pile.json`.

```bash
godot --headless --fixed-fps 60 --path . robot/life.tscn -- every=1.2 for=60
godot --headless --fixed-fps 60 --path . robot/pile.tscn -- seed=1 out=/tmp/pile_1.json
```

## Build an APK

Godot needs its Android export templates, the Android build tools and a debug key ([Godot's guide](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html)). From `game/`:

```bash
godot --headless --path . --export-debug "Android" ../../../playtest/tuppence-playtest.apk
```

"Android emulator" is the same game for an emulator on a desktop computer. Open every build on one before handing it over.

## Make the art again

The machines, coins, prizes, title, icon and hands are modelled and drawn by Python through Blender 5.2 (`pip install bpy numpy scipy pillow`). The sounds are made from sums and need `ffmpeg`. From `art/`, where a machine is `falls`, `mile`, `cove`, `space` or `big`:

```bash
python plates.py shapes mile        # the shapes the pictures are laid over
python plates.py cabinet mile 64    # the machine. The slow one: ten minutes or more without a graphics card
python plates.py props mile 64      # what moves or arrives: the shelf, the sides, the magnet
python shine.py /tmp/work.exr mile  # what its coins reflect. The first name is a file to work in
python hand.py mile
python stills.py coin               # also: cards, bag, icon, title
python coins.py                     # the coins' designs
python models.py shapes             # the prizes and the gull. Then `pictures`, for the prize shelf
python sounds.py && python sounds_fun.py
python squeeze.py                   # after importing: how each new picture is packed. Then import again
```

`preview.py` draws a small, quick version of the machine. `art/kit.py` and `coins/tuning.gd` both hold the machine's measurements, and a test checks that they agree.

How the drawing and the coins work is in [the reference notes](../../docs/products/tuppence/reference/machine.md).
