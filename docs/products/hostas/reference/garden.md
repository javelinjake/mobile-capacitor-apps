# How the garden works

Summary: How a night is played, how it's drawn, and the numbers that matter.

## The rules

Everything in `game/rules` is plain data and sums. It has no screen, no clock and no luck of its own.

- A summer has a number, its luck. The same luck, the same things put out and the same throws always give the same thirty nights, so a test or a pretend gardener can play one.
- A night lasts 80 seconds, a thirtieth of a second at a time. The screen draws everybody part way between two steps, so they glide however fast the phone goes.
- `Beds` holds the three gardens: their plants, how many slugs come each night and from where. `Things` is what you can put out, `Kinds` is who turns up, `Judge` is the shows, and `Words` is every line anybody says.
- How many come depends on how much there is to eat. A bed that's been stripped gets fewer, so one bad night isn't the end of it.
- Next door's bed counts what you've thrown over the fence since May. More flung means more slugs there in August.

## A flick

`Flick` turns how fast your thumb was going into metres. It looks at the last eighth of a second, so a slow drag with a quick end still counts as a flick. If the phone stutters, the whole flick can happen behind one slow picture, so it's never taken to be slower just because the picture was. Under 260 points a second it's put back down. Twenty metres or more and it doesn't come back. Past 34 it goes through the greenhouse and costs you 50p.

A point is a different size on a tablet, so `Hand` corrects for how big the screen really is.

These are the numbers most worth changing after a playtest. "Show my flick", at the bottom of Settings, says how fast each one was and how far it went.

## Setting how hard it is

`robots.sh` plays whole summers with four kinds of gardener: a beginner who's slow and misses, somebody good, somebody who taps, and somebody who does nothing. A beginner should come home with something about three times in four, and doing nothing should never win. The tests check both, for each bed.

## The look

- Godot's Compatibility renderer lights everything in screen colours, with no conversion. Colours in the art scripts are what you see, and the lights on any one thing shouldn't add up to much more than one or it goes white.
- A leaf's holes come from one picture. A pixel's hole opens once enough of the plant's gone, so they're always in the same places and only get bigger.
- Slime is a small picture of the bed that the rules draw on and the soil shader reads.
- Nothing that moves is drawn with a `MultiMesh`, or with Godot's own particles, which use one. Some Android graphics drivers stop for good on one that keeps changing. `tests/screens_test.gd` fails if one turns up.
- `Quality` watches the frame rate. If the phone can't keep up for four seconds, the moon stops casting shadows and the garden's drawn with fewer dots. The words stay sharp.

## Saving

The garden's kept each evening and each morning, in two files, so there's always a good one if the phone dies half way through writing. A night isn't kept. Leave in the middle of one and it's that evening again, with everything where you put it.
