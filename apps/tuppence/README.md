# Tuppence

A seaside coin pusher, made with [Godot](https://godotengine.org) 4.7.2. Everything stays on the phone: no account, no server, no network.

```
game/     the Godot project
  rules/    prices, prizes, money and saving. Plain sums, no pictures
  coins/    the coins and shelves, and how they move
  look/     how it's drawn: the light, the coins, the bulbs, Dad's hand
  screens/  the words and buttons
  sound/    what plays when, and the sounds
  tests/    checks on all of the above
  robot/    plays the game by itself, to time it and to take pictures
  art/      made by the scripts below. Don't edit these by hand
art/      the scripts that draw the pictures and make the sounds
```

Every price is in `rules/upgrades.gd` and every size and strength in `coins/tuning.gd` and `rules/config.gd`.

## Run it

Open `game/project.godot` in Godot 4.7.2 and press play. A mouse click counts as a tap.

## Test it

From `game/`:

```bash
godot --headless --path . --import                         # once, and after new art
godot --headless --fixed-fps 60 --path . tests/run.tscn    # everything, about three minutes
godot --headless --fixed-fps 60 --path . tests/run.tscn -- part=1/3   # a third of them, to run three side by side
```

`pnpm review` and CI don't run these, because they need Godot.

After changing a price or how coins move, let the robot play it through. It prints how long it waited for each upgrade:

```bash
godot --headless --fixed-fps 60 --path . robot/play_through.tscn -- seed=1 every=0.9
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

The machine, the coins, the ducks, the title, the icon and the hand are modelled and drawn by Python through Blender 5.2 (`pip install bpy numpy scipy pillow`). The sounds are made from sums and need `ffmpeg`. From `art/`:

```bash
python plates.py shapes          # the shapes the pictures are laid over
python plates.py cabinet 88      # the machine. The slow one: 20 minutes or more without a graphics card
python plates.py props 72        # what moves or arrives: the shelf, the sides, the magnet
python plates.py late 56         # the third shelf and the sign
python stills.py coin 96         # also: ducks, icon, title
python hand.py 40
python coins.py && python duck.py && python sounds.py
```

`preview.py` draws a small, quick version of the machine. `art/kit.py` and `coins/tuning.gd` both hold the machine's measurements, and a test checks that they agree.

How the drawing and the coins work is in [the reference notes](../../docs/products/tuppence/reference/machine.md).
