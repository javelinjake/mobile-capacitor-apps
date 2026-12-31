# You decide where he digs

Status: built
Size: large
Summary: A joystick and a Dig button, every swing where you point and the same size, a toothpick to start with, and a hole that's easier to see.

## Why

The [first playtest](../playtests/2026-12-31.md). Most of the notes come from one choice: you hold a thumb on some earth, and he decides where to stand, what to hit and how hard. It should be you.

## What is there today, and what changes

### Moving and digging

| Note | Today | Change |
| --- | --- | --- |
| More controls, like a joystick | The thumb's a spot on the ground (`dig/hole.gd:131`) and he finds his own way to it (`:243`) | A joystick on the left: walk, climb, and pull down to let go of a wall. It comes up wherever your thumb lands on that side. A big Dig button on the right, held down to dig, with the tool you've got on it. Left-handed swaps them, and "Tap to dig" means one thumb is enough. |
| Digging behind you | To get somewhere he makes room round himself first, by his feet, his head or the far side (`dig/spadework.gd:44` and `:84`) | He digs the way the stick points and nowhere else. The aim stays where you left it when you let go. Making room for himself goes. |
| Slow, then loads at once | Along is 11 times as quick as down (`rules/config.gd:40`), each swing that does nothing makes the next one bigger (`dig/hole.gd:273`), and a place opens whole (`dig/room_shapes.gd:53`) | One tool takes one size of bite, whichever way it's pointing. Harder ground takes more swings, and you see it crack before it goes. A place caves in over a couple of seconds, from the hole you made. |
| Finds | Hold a thumb on one and he cuts round it | Dig next to it and it works loose. Hitting it only knocks it, so steering is never punished. |

### Seeing it

| Note | Today | Change |
| --- | --- | --- |
| Can't see what you're digging | Nothing marks it, and he's stood in front of it (`dig/hole.gd:442`) | The piece the next swing takes is outlined, and cracks as he works on it. Dug space is a good bit darker than solid ground, with a crisp edge. The camera comes in, so he is about a third bigger. |
| The animation's off | The top hand is put behind his back when he digs along (`man/moves.gd:65`), so the handle goes through him. A swing is 0.3 seconds, and digging down swaps sides every swing (`dig/spadework.gd:88`) | New swings with the tool in front of him the whole time: wind up, hit, prise, throw. The earth goes at the moment it's hit. He only turns round when you point the other way. Each kind of tool has its own: poke, scoop, dig, overhead, drill. |
| First person's hard to follow | A camera on his hat, in a slice too thin to look round in (`dig/view.gd:8`, `dig/hole.gd:174`) | It comes out: the eye button, his hands, looking about and its setting. |
| Push the graphics further | The ground is kept on a 20 cm grid, so dug walls are smooth and smeary (`ground/block.gd:6`) | A finer grid if the phone can take it, spade marks and stones in the walls, loose earth that heaps up by his feet, roots and worms, a warmer pool of lamplight, and better dust. The garden, the man and Dave keep their look. |

### Tools

Every one has its own model, picture in the shed, swing and sound. Speeds are against the first build's first spade. What each costs is in `rules/tools.gd`.

| | Tool | Speed | How he uses it |
| --- | --- | --- | --- |
| 1 | Toothpick | 0.25 | Poke |
| 2 | Teaspoon | 0.4 | Scoop |
| 3 | Fork, from the kitchen | 0.6 | Poke and prise |
| 4 | Ladle | 0.8 | Scoop |
| 5 | Trowel | 1.1 | Scoop |
| 6 | Garden fork | 1.5 | Dig |
| 7 | Spade | 2 | Dig |
| 8 | Pickaxe | 2.8 | Overhead |
| 9 | Big shovel | 3.8 | Dig |
| 10 | Road drill | 5.5 | Drill |
| 11 on | Bigger drills, for ever | 1.2 times the last | Drill |

A better tool takes a bigger bite as well as a quicker one. There's something to sell just under the grass, so the teaspoon should come within about a minute.

A hole that's already been started carries on, with the finds and the money. The spade becomes the tool nearest to it in speed. To start from the toothpick, use "Start a new hole" in Settings.

## Decided

First person comes out, on the owner's say-so. The closer camera does its job, and there's one set of controls to learn.

## How it came out

- **Aim.** The playtest's measurements again, in [its notes](../playtests/2026-12-31.md#measured-again). Two things aren't what the plan asked for. Going along he digs a tunnel as tall as he is, so what comes out by his head and his boots is more than 45 degrees from his chest. And pointed up at a slant, 3 bites in 71 are still level with him, at his boots.
- **Pace.** The robot buys the teaspoon after 40 seconds and never gets stuck, from the lawn or starting at 100 m and 500 m.
- **Swings.** Looked at a step at a time for every kind of tool, down, along, up and at a slant: the tool's in his hands and in front of him.
- **Speed.** Digging takes under 0.1 ms in a middling frame and about 1 ms in the worst, the same at 500 m as at the top. The save is 229 KB there.
- **Still to do:** play it on the phone. How the stick and the button feel, the buzz, and the speed on that phone can't be checked anywhere else.
