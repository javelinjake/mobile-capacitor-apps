# Hostas

A game about slugs. You put things out in the evening, and when it's dark you pick them up and fling them over the fence. Thirty nights, three beds, a village show, an open garden and the big show in August. The first ten nights are free.

It's made with Godot 4.7.2, not React and Capacitor, because it's a 3D game about how a flick feels. Everything's on the phone. There's no server, no account and no adverts.

## Where things are

- `game/rules` is the game itself: the nights, the slugs, the shows, what things cost and every word anybody says. It never touches the screen, and the same summer played the same way always ends the same.
- `game/look` draws whatever the rules say is there. `game/screens` is everything you press. `game/main.gd` joins them up.
- `game/sound` plays the sounds and the buzzes.
- `game/robot` has pretend gardeners who play whole summers, and the scripts that take pictures.
- `game/tests` has the tests.
- `art` has the Python scripts that make every picture, shape and sound. Nothing was drawn or recorded by hand.

## Playing it on a computer

Open `game` in Godot 4.7.2 and press play. The mouse is your finger.

## Tests

```bash
apps/hostas/test.sh           # all of them, about a minute
apps/hostas/test.sh rules     # one file
apps/hostas/robots.sh many=24 from=1 to=10   # how summers go for four kinds of gardener
```

The tour goes round the screens and takes pictures of them:

```bash
cd apps/hostas/game
xvfb-run -a godot --audio-driver Dummy --fixed-fps 60 --path . robot/tour.tscn -- out=/tmp/tour night=8 stops=evening,stock,night,morning
```

## Making the art again

The scripts need Python with NumPy, SciPy and Pillow. Run one from `art`, then `squeeze.py` once Godot has imported what it made, then import again. `game/robot/portraits.tscn` takes the little pictures on the buttons, and `logo.py` makes the name and the icon from them.

## An APK

```bash
cd apps/hostas/game
godot --headless --path . --export-debug "Android" ../../../playtest/hostas-playtest.apk
```

Put `version/code` up by one in `export_presets.cfg` first. It's signed with your computer's debug key, so one made on another computer won't install over it. The bottom of Settings has things for testing: any night you like, how fast your flick was, the frame rate, and a pretend shop.

## Not done yet

The shop is a pretend one. Selling it for real needs a billing plugin and a product in each store.
