# How the hole works

Summary: How the ground is kept, drawn and dug, how he gets about in it, and the numbers that matter.

## The ground

The earth is a grid of points 20 cm apart, each holding how far inside the ground it is: above nought is earth, below is air. A spadeful is a ball that pushes those numbers down. It's kept in blocks 3.2 m across (`ground/block.gd`), and a block only exists once somebody has dug near it, so untouched ground costs nothing.

Blocks near him are turned into shapes in the background (`ground/mesher.gd`). Blocks he's left behind are packed and put away, so the last metre costs the same as the first. In the test that digs 500 m, memory grows by about 2 MB between 100 m and 500 m, and the save is about 600 KB.

The front is cut away like a doll's house. That's the same ground with everything nearer than the cut thrown away, and a flat face drawn across it. First person is the same ground again, uncut.

What the earth looks like is a picture and a bump map for each of 14 kinds, painted by `art/earth.py` and mixed in `ground/earth.gdshader`. Which kind is where is worked out from the depth, in `ground/layers.gd` and again in `layers.gdshaderinc`. **Change one and you must change the other.**

## The light

There are no Godot lights on anything except one soft sun for shadows. The headlamp and the daylight are worked out in the shaders, from numbers `look/lamplight.gd` tells all of them at once. That's what keeps it quick, and why the man, the finds and the walls all match.

The garden, seen from the lawn, is a picture rendered in Blender, with him, Dave and the bucket standing in it for real.

## Digging

`dig/hole.gd` decides what happens; `dig/spadework.gd` picks where the next spadeful goes.

1. Is his chest near enough to the thumb? If so, dig there.
2. If not, is there a way to it through what's dug (`dig/paths.gd`)? If so, go: walk, climb the wall, or drop.
3. If there's no way, dig towards it, wide enough to stand in.
4. If there's a way but something catches on him, take a bit off whatever it is.
5. If he's climbed a wall to get there, he hangs on while he digs, and for three seconds after you let go.

Holding a find makes him cut round it and leaves it alone. It comes free once 72% of the way round is clear. Digging through one that isn't being held breaks it after four knocks, and it's worth half.

He isn't a physics body. `dig/walker.gd` moves him by reading the ground's own numbers in steps of a sixtieth of a second, however slowly the phone draws, so he can't fall through the floor.

**The robot is the check.** It plays for hours in a minute and says `STUCK` when he can't get to something in 70 seconds. Steps 4 and 5 both came from that. Run it after touching any of these files.

## Things that move

Don't draw anything that moves with a `MultiMesh` or with Godot's particles. Phones have been seen to leave the picture where it was. Clods, dust and finds are ordinary nodes, made once and used again.

## The numbers

All in `rules/config.gd`, apart from how it feels, which is in `dig/feel.gd`.

- **Down is slow and along is quick.** `DOWN` and `ALONG` are how far a spadeful gets him, straight down and any other way. Depth is the score, so it's the part you wait for. Going and getting something you can see should never be a chore.
- **The ground gets harder** by the same again every `HARDER_EVERY` metres, and a better spade gets 1.2 times as far.
- **Prices** go up 1.6 to 1.72 times each, and 1.34 times after the tenth.

How far a robot that never stops to think gets, starting from the lawn:

| | Quick | In no hurry |
| --- | --- | --- |
| 10 m | about 3½ min | about 4½ min |
| 50 m | about 18 min | about 23 min |
| After 30 min | 93 m | 65 m |

A person will be slower than this. The plan was 39 minutes to 50 m. To slow it all down, turn `BITE` down.

## Finds and rooms

What's buried where comes from the garden's seed, so nothing about it is saved except what's been taken. There are 60 things to find. Rooms (`rules/rooms.gd`) are at fixed depths down to 255 m, then there's one every 60 m for ever. Nothing is buried inside a room.

## Saving

After every trip, every 45 seconds down the hole, and whenever the game goes into the background. It writes a new file, checks it reads back, then swaps it in, and keeps the one before (`rules/keeper.gd`).
