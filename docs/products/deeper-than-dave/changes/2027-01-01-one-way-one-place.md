# One way, one place

Status: proposed
Size: large
Summary: Hold the stick and every swing lands in the same place in front of him, and a rebuilt man whose tool is never behind him.

## Why

The [second playtest](../playtests/2027-01-01.md). He still seems to dig at random, and he's drawn with the fork and parts of himself behind him.

## What is there today, and what changes

### Digging

| Note | Today | Change |
| --- | --- | --- |
| Random places | The way is cut in pieces, each picked from a row of lines across it (`dig/pieces.gd:98`), so the next one hops from his knees to his hat | The way's one shape, as tall and as wide as he is, and each swing moves all of its front on. The tool lands in one spot for each direction, unless a find's just come out of there. |
| A drifting thumb | Within 12 degrees or so of straight counts as straight | Within 22 degrees is straight, and once it is, it stays straight up to 30 |
| Uneven tunnels | A lump is left wherever two pieces don't meet | One smooth cut, rippled but level |
| Which bit's next | A ring, which hops about with the pieces | The ground ahead is lit, with cracks where the tool's going to land |
| The tool stops at the wall | It's drawn on top of the earth | The end of it goes into the ground |

How long it takes to get anywhere stays about the same.

### Getting about

| Found on the way | Change |
| --- | --- |
| He could stand on, or hang from, nothing | He needs a floor, a wall, a roof or the rope. In the open he goes to the rope and climbs that. |

### The man, and Dave

| Note | Today | Change |
| --- | --- | --- |
| Fork behind him | Over the shoulder to walk (`man/moves.gd:41`, `man/swings.gd:195`), and behind his back for the rest (`man/swings.gd:171`) | In the near hand, in front of him, for everything |
| Parts go behind | One pose turned to face left or right, so near and far swap over (`man/body.gd:110`) | Posed as you see him and flipped for left, turning to face you half way so the flip doesn't show. Elbows are kept out of his middle. |
| Hands come off the tool | Arms that are too short just stop (`man/body.gd:124`) | The tool comes to his hands |
| The body | | Rounder, with sloping shoulders, elbow patches, bigger hands, and trousers tucked into bigger wellies |

## Done when

- A test holds the stick with a drifting thumb, and all but 1 swing in 25 land in the same place. It's 8 in 390 in the trial copy, where finds had just come out.
- Tests go through every pose with every tool: nothing's over the tool, his hands are on it, and his arms don't go through him.
- The robots play from the lawn, 100 m and 500 m without getting stuck.
- It's been played on the phone.
