# How the machine works

Summary: How Tuppence is drawn and how its coins move, and the numbers that matter.

## The picture

The aim is a machine that looks like a photograph and still runs at full speed on a phone.

1. **The machine is a finished picture laid over real shapes.** Blender draws it once with proper light: reflections, soft shadows, glowing bulbs. The game has the same shapes as simple models and shines that picture back onto them from where Blender's camera stood (`look/plate.gdshader`). Because the shapes are real, coins pass behind the frame, and the view can lean as you tilt the phone.
2. **The coins are drawn live**, each on its own. Each reflects a small map of the inside of the machine (`shine.png`), with its design stamped into the metal, and a different amount of wear. **Polish the coins** makes them shinier.
3. **Shade comes from a view from above.** Each frame, a small picture of how high the coins are is drawn from the top, then blurred. Any coin or shelf can then tell how closed-in it is (`shade_at` in `look/light.gdshaderinc`). It costs far less than real shadows and looks softer.
4. **The colours match.** The game bends bright light into colour the same way Blender does (`film`), so live coins sit in the drawn machine without a join.

### Drawing things that move

Don't draw anything that moves or changes with a `MultiMesh`. It's the usual way to draw lots of the same thing, and it works on a computer and on an emulator. On the owner's phone the picture stays as it was, so the coins hung still while the game went on ([what happened](../playtests/2026-12-29.md)).

So each coin is its own `MeshInstance3D`, about 300 things to draw in all. The shader still needs to know which coin it's drawing, and a coin's thickness tells it: each is drawn up to a fourteenth thicker than it is, too little to see (`TELL` in `look/coin_view.gd`). The bulbs are one shape that never changes, and `look/lights.gdshaderinc` works out how bright each is from the time. `tests/look_test.gd` fails if a batch comes back.

### On a slow phone

If a phone can't keep up, `look/quality.gd` draws the 3D slightly smaller, in four steps. Words and buttons stay sharp.

The camera's lens slides rather than tilts, so the machine sits between the money and the shop on any shape of screen. Godot's own functions for turning a place into a spot on screen don't allow for that slide; use `Eye.see` and `Eye.way_to`.

## The coins

Godot's physics (Jolt) moves them, sixty steps a second, in units where a coin is 1 across.

- The top shelf slides back and forth. A wiper holds its coins still as it goes back, so the front ones drop.
- A coin over the front is won. One in the gaps at the sides is lost, until **Block the sides**.
- Slippery coins slide apart and look sparse; grippy ones pile up and stop falling. `COIN_FRICTION` is the balance.
- The game opens with a pile the robot made earlier (`coins/pile.json`). It tries many and keeps the one that starts dropping coins soonest, because a pile that has settled does nothing for the first dozen taps.
- **The pile never lies still.** Pushed only by the shelf, the lower pile moves just when a coin lands behind it, and looks like a picture the rest of the time. So the bed draws it back a little as the shelf goes back, and helps it on as the shelf comes forward (`SHUFFLE_BACK`, `SHUFFLE_ON`).
- The front strip of the bed is polished (`LIP`), so coins go over in ones and twos and not only in heaps.
- With nobody dropping coins for 15 seconds the shelf slows down. At full speed it would slowly shake the machine empty.
- A coin you've just dropped is always a shiny one, so you can follow it down.
- Coins aren't saved, only money, upgrades and prizes.

Different phones can round sums differently, so two games never match coin for coin. The rules don't mind: only what falls is counted, and only once. A test checks that every coin is always accounted for.

## How long it takes

The robot taps about once a second and buys the cheapest thing as soon as it can.

| Prices | Time to break the machine |
| --- | --- |
| Full | 19 minutes |
| Playtest (`PACE` in `rules/config.gd`) | 10 minutes, about 8 for a fast tapper or 13 for a slow one |

Something is always close: nothing takes the robot much more than two minutes to afford.
