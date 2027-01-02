# How the gardens work

Summary: How a garden's played, who notices what, how it's drawn, and the numbers that matter.

## The rules

Everything in `game/rules` is plain data and sums. It has no screen, no clock and no luck of its own, so the same presses always end the same way.

- It moves a thirtieth of a second at a time. The screen draws everything part way between two steps, so it glides however fast the phone goes.
- `Gardens` is the eighteen gardens, each one a plain list: what the ground is, what you can climb, where the bones are, which bit the light watches. The pictures, the rules and the solver all read that one list.
- `Night` is one go at one garden. `Moves` is how he gets about, `Loud` is how much noise each thing makes, and `Watch` is everybody who might notice.
- The next house opens once you're over the far fence of the one before, however little you got.

## Who notices

- **A garden light** watches a patch of ground, marked with dashes. It only notices quick things, so sneaking gets you past. Once it's on, somebody's at the window in a second and a quarter, or half a second if they're up already. Then you've got 0.85 seconds in the light.
- **A bedroom light** comes on for noise. Landing on a bin is enough.
- **A dog** wakes at 60 on the noise bar, which is where it goes red. Its lead only reaches so far, and it can't get you off the ground.
- **Music and rain** cover noise. Music covers everything. Rain covers anything quiet.
- **Somewhere to hide** works if you're behind it and sneaking.

The numbers most worth changing after a playtest are at the top of `watch.gd`, `moves.gd` and `loud.gd`. Run `solve.sh all` after changing any, because a garden might not have a way through any more. Slow night doubles how long lights and people take, and changes nothing else.

## Setting how hard it is

`solve.sh` looks for a route that gets every bone and the shoe with nobody any the wiser, and keeps it in `ways.json`. A test plays all eighteen back. Another plays each one 200 times with the timing slightly off, the way a thumb would be, and checks no garden's easier than the one three doors before it.

## The look

- Godot's Compatibility renderer, in screen colours. The moon and the garden lights cast shadows, and everything else is painted on by the art scripts or the shaders.
- Nothing's drawn with a `MultiMesh`, Godot's own particles or a `Skeleton3D`. Some Android graphics drivers stop for good on them. Animals and people bend in the vertex shader instead (`look/puppet.gd`), and `tests/screens_test.gd` fails if one of the others turns up.
- Only the fox is orange, and only being noticed is red. That's how you find both at a glance.
- Everything you can hear, you can see too: a ring for a noise, a light for a click.
- `Quality` watches the frame rate. If the phone can't keep up for four seconds, the garden's drawn with fewer dots, then the moon stops casting shadows, then the lights do. The words stay sharp.

## The buttons

`screens/pads.gd` follows every finger itself, because Godot's own buttons only notice the first. A near miss still counts, a thumb can slide from one arrow to the other, and a thumb between Sneak and Jump presses both. With bigger buttons on, they can be dragged anywhere in the bottom half.

## Saving

Your best paw prints, the shoes, and whether you've bought the rest. Two files, so there's always a good one if the phone dies half way through writing. Nothing's kept in the middle of a garden.
