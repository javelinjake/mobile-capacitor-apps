# A beach that looks like one

Status: built
Size: large
Summary: Lit sand, water and castles drawn by the graphics chip, a different castle every go, waves that break against walls instead of under them, and another go on clean sand.

Asked for in the [playtest of 27 December](../playtests/2026-12-27.md).

## What changed for the player

- **The picture.** Sand with grain, ripples and damp patches, water with depth, froth and light on it, and castles and
  rocks that throw shadows. Night beaches are the same scene by moonlight.
- **The castle.** Seven plans, with the towers, tops, walls and flag varied on each. A beach goes through all seven before
  one comes round again. A clip shows the castle that was played.
- **Waves and walls.** Water climbs the side of a wall as far as it really stands, and lies on top only when it is over.
- **Another go is a fresh start.** This departs from the [specification](../reference/SPEC.md), where the big button was
  "Tweak it" and put the digging back. "Keep my digging" is still there as a small button. Digging that has not met a
  tide yet is still kept when the game is closed.

## What did not change

The water, the sand and every number in the rules. All eighty beaches, their third stars, the daily table and results
sent between phones work as before. Which castle is drawn makes no difference to the sea: they all have four towers and a
keep on the same circle of sand, and fall at the same strengths.

## How it is drawn

- `lib/drawing/painter.ts` picks the picture. The lifelike one (`real/`, WebGL 2) is fetched after the first screen, so it
  is not in the first download. The flat one (`flat/`) is what there is without it.
- `lib/drawing/shown-water.ts` works out what water to show from the tide, for both pictures. It only reads.
- `lib/castle/` designs a castle from the beach and the number of goes, the same on every phone.
- **A phone that falls behind** gets the same picture in less detail, twice, then the flat one until the game is next
  opened. A browser with no graphics chip gets the flat one from the start.

## Not checked

- **Speed and battery on a real phone.** The sums done for each picture take under a tenth of a millisecond on the
  computer it was built on, but what it costs a phone's graphics chip cannot be measured there. Play for ten minutes on
  the oldest phone to hand and see whether it stays lifelike, and whether the phone gets warm.
- **Safari and the iPhone app.** Every browser test ran in Chromium, including the ones in the shape of an iPhone.
