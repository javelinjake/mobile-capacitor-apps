# The first ten minutes

Status: built
Size: large
Summary: Penny Falls, the first machine, playable from the first coin to breaking it in about ten minutes, in Godot, with the finished look.

Branch: `claude/lucid-noether-423w6q`.

## Why

The coins were already proven in a flat drawing. What wasn't proven is whether the game looks and feels good enough to want: heavy coins, real light, a proper arcade. That is worth finding out on one machine before making five.

## What is in it

- Penny Falls from start to finish: all twelve upgrades, five ducks to win, big falls, Dad, the magnet, and the third shelf that breaks it.
- The title, the shop, the prize shelf, settings, saving, sound and vibration.
- For the playtest only, in Settings: show the frame rate, earn five times faster, start again. The card at the end lists how long it took and how smoothly it ran.

## What is not

The other four machines, coins earned while you're away, anything to buy, and the ending.

## Changed from the plan

- **Godot, not a canvas in the shared starter.** The look needs real 3D. See [how it works](../reference/machine.md).
- **Real physics, not the hundred-line version.** In 3D, coins stack, tip and slide, so the engine's physics does it. How often coins fall was tuned again with a robot player.
- **Lower prices from the fourth upgrade on**, so the whole machine fits in ten minutes. `PACE` in `rules/config.gd` holds the discounts; all ones is the full price. At full price the robot takes about 19 minutes.
- **The hopper fills half as fast again**: 1.2 coins a second and not 0.8, and 2.4 once it's oiled. More coins going in is more coins dropping. It came from [the first playtest](../playtests/2026-12-29.md).
- **Holding to drop is offered after two minutes**, not five, for the same reason.

## How it ended

The owner played it on their own phone and asked for the rest: [the playtest](../playtests/2026-12-29.md), [the rest of the game](../changes/2026-12-29-all-five-machines.md). They said it works really well. The frame rate itself was never written down.

`PACE` went when the other machines came. Every price now comes from a robot player.
