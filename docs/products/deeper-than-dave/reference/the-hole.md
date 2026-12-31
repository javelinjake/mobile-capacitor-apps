# How the hole works

Summary: How the ground is kept, drawn and dug, how he gets about in it, and the numbers that matter.

## The ground

The earth is a grid of points 5 cm apart, each holding how far inside the ground it is: above nought is earth, below is air. It's flat, like a doll's house with the front off: the hole goes left, right, up and down, and how far back it goes is worked out when it's drawn. A bite is a circle that pushes those numbers down (`ground/strip.gd`). It's kept in strips across the garden, and a strip only exists once somebody has dug near it, so untouched ground costs nothing.

Nothing is turned into shapes. The numbers near him go to the phone as a small picture, and `ground/earth.gdshader` works out for each dot of the screen whether it's on the cut face, or looking through a hole at a wall, a floor or the back. So every edge is as sharp as the screen.

Strips he's left behind are packed and put away, so the last metre costs the same as the first. In the test that digs 500 m, memory grows by less than 1 MB between 100 m and 500 m, and the save is about 230 KB. A hole from the first build, which was made of cubes, is turned into strips when it's opened (`ground/old_ground.gd`). `tests/first_build_hole.dat` is a real one.

A place he breaks into is hollowed out in the numbers at once, and the shader hides that and lets it fall in from the hole he made over a couple of seconds.

What the earth looks like is a picture and a bump map for each of 14 kinds, painted by `art/earth.py` and mixed in `ground/earth.gdshader`. The marks the tools leave in the walls are a fifteenth bump map. Which kind is where is worked out from the depth, in `ground/layers.gd` and again in `layers.gdshaderinc`. **Change one and you must change the other.**

## The light

There are no Godot lights on anything except one soft sun for shadows. The headlamp and the daylight are worked out in the shaders, from numbers `look/lamplight.gd` tells all of them at once. That's what keeps it quick, and why the man, the finds and the walls all match.

Below about 10 m the daylight's gone, and what the lamp doesn't reach is dimmer and bluer (`gloom` in `look/clay.gdshaderinc`), but never too dark to make out. The beam and the dust in it are one sheet a little way into the hole (`look/air.gdshader`), so solid ground hides it.

The garden, seen from the lawn, is a picture rendered in Blender, with him, Dave and the bucket standing in it for real.

## Digging

You point with the stick and he digs that way while Dig is held (`screens/controls.gd`, `dig/digging.gd`). Pointing within 12 degrees of straight along, up or down counts as straight. The aim stays where it was left.

`dig/pieces.gd` picks each bite. The way he clears is his own shape and a bit of room, pushed along the way he's pointed.

1. Look out from him along that way, on lines right across his height and width, for the nearest earth. That's the next bite, nearest first, from the top down.
2. Nearest is measured from a nearly flat front (`FLAT`), not from his outline. Otherwise the room for his head and boots gets left until he's level with it, and it looks as if he's digging behind himself.
3. If there's nothing there but something has caught him, dig that, as long as it isn't behind him.
4. Straight down and straight along keep to one line, or the way would wander.

Each tool takes one size of bite. Each swing does a set amount of work, and the bite comes out whole once it's had enough, so hard ground means more swings and never bigger lumps. Work already done on a bite still counts if he's moved off it and comes back.

A find comes loose when enough of the ground round it has gone (`dig/buried_things.gd`). Hitting one only knocks it. If the bucket's full it lies on the floor until there's room (`dig/loose.gd`).

He isn't a physics body. `dig/walker.gd` moves him by reading the ground's own numbers in steps of a sixtieth of a second, however slowly the phone draws, so he can't fall through the floor. While Dig is held he hangs on to a wall. Pull the stick down to let go.

**The robot is the check.** It uses the stick and the button like anybody else, plays for hours in a minute, and says `STUCK` when he can't get to something in 90 seconds. Run it after touching any of these files. Two ideas that looked better on paper, a narrower way on slopes and doing the middle of a slope first, both had him caught all the time.

## Things that move

Don't draw anything that moves with a `MultiMesh` or with Godot's particles. Phones have been seen to leave the picture where it was. Clods, dust and finds are ordinary nodes, made once and used again. Clods lie where they land until all 76 have been used, then the oldest is thrown again.

## The numbers

All in `rules/config.gd`, apart from how it feels, which is in `dig/feel.gd`.

- **The tools** are in `rules/tools.gd`: how fast each gets through ground, how big a bite it takes, how long a swing is and what it costs. `RATE` slows them all down or speeds them all up.
- **The ground gets harder** by the same again every `HARDER_EVERY` metres, some kinds more than others (`TOUGH`), and each drill after the first gets through it 1.2 times as fast as the last.
- **Prices** of the bucket, lamp and winch go up 1.6 to 1.72 times each, and 1.34 times after the tenth. The tools have their own, and drills go up 1.36 times.

How far a robot that never stops to think gets, starting from the lawn with the toothpick:

| | Quick | In no hurry |
| --- | --- | --- |
| Teaspoon | 40 seconds | 55 seconds |
| 10 m | about 5 min | about 7 min |
| Spade | about 17 min | about 23 min |
| 50 m | about 23 min | about 33 min |

A person will be slower than this. The plan was 39 minutes to 50 m.

## Finds and rooms

What's buried where comes from the garden's seed, so nothing about it is saved except what's been taken. There are 60 things to find. Marbles and a toy car are always just under the grass, so there's something to sell in the first minute. Rooms (`rules/rooms.gd`) are at fixed depths down to 255 m, then there's one every 60 m for ever. Nothing is buried inside a room.

## Saving

After every trip, every 45 seconds down the hole, and whenever the game goes into the background. It writes a new file, checks it reads back, then swaps it in, and keeps the one before (`rules/keeper.gd`).
