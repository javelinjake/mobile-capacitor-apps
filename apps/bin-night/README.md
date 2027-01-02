# Bin Night

A game about a fox. It's bin night, every garden on the street has chicken bones in it, and you have to get them and get out before anybody looks. Eighteen gardens, each with somebody's shoe in it too. The first three are free.

It's made with Godot 4.7.2, not React and Capacitor, because it's a 3D game about running, jumping and light. Everything's on the phone. There's no server, no account and no adverts.

## Where things are

- `game/rules` is the game itself: the gardens, how he moves, what's loud, who wakes up, and every word it says while you're playing. It never touches the screen, and the same presses always end the same way.
- `game/look` draws whatever the rules say is there. `game/screens` is everything you press. `game/main.gd` joins them up.
- `game/sound` plays the sounds and the buzzes.
- `game/solver` finds a way through a garden that gets every bone and the shoe with nobody any the wiser.
- `game/robot` has the scripts that take pictures.
- `game/tests` has the tests.
- `art` has the Python scripts that make every shape, picture and sound. Nothing was modelled, drawn or recorded by hand.

## Playing it on a computer

Open `game` in Godot 4.7.2 and press play. Arrows or A and D to run, Shift to sneak, Space to jump. A game controller works too.

## Tests

```bash
apps/bin-night/test.sh          # all of them, in well under a minute
apps/bin-night/test.sh fox      # one file
```

They play every garden through with fingers on the real buttons, as well as checking the rules.

## Changing a garden

They're all in `game/rules/gardens.gd`. Run the solver on any you change:

```bash
apps/bin-night/solve.sh 14          # says whether there's a way through
apps/bin-night/solve.sh 14 write    # and keeps the route, for the tests and the pictures
```

If it can't find one, change the garden and not the rules.

## Pictures

```bash
apps/bin-night/tour.sh /tmp/tour                            # every screen
apps/bin-night/tour.sh /tmp/small stops=play no=8 at=3/6 size=360x640
apps/bin-night/film.sh /tmp/film 2 8 20 at=1,2,3            # gardens being played
```

Both use the graphics code phones use, and both need `xvfb`.

## Making the art again

The scripts need Python with NumPy, SciPy, scikit-image, trimesh, embreex, fast-simplification, Pillow and fontTools. Run one from `art`, then import again with `godot --headless --import --path game`. `game/robot/portraits.tscn` takes the pictures of the shoes and the fox in the bin, and `logo.py` makes the name and the icon.

The letters are Bungee and Karla, both under the SIL Open Font License.

## An APK

```bash
cd apps/bin-night/game
godot --headless --path . --export-debug "Android" ../../../playtest/bin-night-playtest.apk
```

The first time, add `--install-android-build-template` before `--export-debug`. That unpacks Godot's Android project into `game/android`, which isn't committed. It needs Java 17 or later and the Android SDK, both set in Godot's editor settings, and it downloads a fair bit. It's built with Gradle and not the quick way, because the quick way opens on a white page, and because a shop plugin will need it.

Put `version/code` up by one in `export_presets.cfg` first. It's signed with your computer's debug key, so one made on another computer won't install over it. The bottom of Settings has things for testing: every garden open, the frame rate, and a pretend shop.

## Not done yet

The shop is a pretend one. Selling it for real needs a billing plugin and a product in each store. There's no iPhone build.
