# How the water and the beaches work

Summary: How a tide is worked out, how the solver sets the third star, and how to change a beach, make a new one or replace a day’s.

Everything here is in `apps/high-tide/core`, which has no screen in it.

## A tide

A beach is a grid of 39 by 62 squares. Each has a height of ground, a height of sand, a depth of water and the flow to the
squares on its right and below. `stepTide` moves it on by a sixtieth of a second: speed changes with the slope, no square
gives away more than it has, and moving water wears sand down. It is the design’s own code in TypeScript, and
`tests/prototype.json` holds what that code did, so a change that alters one bit of it fails.

Only the scoops are ever saved or sent. Any phone can play the same tide again from them, because the sums use nothing but
adding, multiplying, square roots, smallest and largest, which every phone does alike. A browser test compares a checksum
with Node’s.

Every number that affects how the water behaves is in `src/tide/numbers.ts`. **Changing one changes every beach**: the
tests will then say which solutions no longer hold, and `solve` has to be run again.

## The solver

`solve` looks for the fewest scoops that keep half the castle. It adds the best of 25 random scoops, nudges the ends about
for a few hundred tries, and starts again with one more scoop. It then moves every end of its answer about and checks the
castle still stands most of the time, so the third star never needs a scoop put down to the exact pixel. Last, it takes
out any scoop the others can do without.

- `src/beaches/best.json` is the third star for each beach, which the game reads.
- `solutions/beaches.json` is a layout that earns it. The tests replay all eighty on every change.

## Changing a beach

Beaches are plain data in `src/beaches/<group>.ts`. Change one, then:

```bash
pnpm --filter @ld/high-tide-core solve                # solves whichever have changed, a minute or two each
pnpm --filter @ld/high-tide-core test:unit
```

If it came out too easy or too hard, `tune` turns its waves up or down until it takes the number of scoops you want, and
prints the waves to paste in:

```bash
pnpm --filter @ld/high-tide-core tune the-moat:3
```

The tests hold every beach to the same rules: doing nothing loses it; its solution still keeps half the castle, in the
scoops the beach gives and in whole units, which is all a finger can do; and its castles and rocks are on the sand and
clear of each other. Each of the four free groups takes more scoops on average than the one before.

## The daily beaches

A hundred are ready in `src/daily/dailies.json`, starting on 24 December 2026. They go by in order, then once more in a
mirror, and round, so nothing runs out. `make:dailies` draws each from its number, turns its waves up until the obvious
layouts fail, solves it, and keeps it if it takes between two and six scoops.

A day that has been played must stay as it was, or everybody’s results for it change. To replace one that has not come
yet, name its number, and look at it before it goes out:

```bash
pnpm --filter @ld/high-tide-core make:dailies 17
```
