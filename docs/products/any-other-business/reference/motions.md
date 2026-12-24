# The motions: how they are written, checked and balanced

Summary: Where the 350 motions live, how to add one, what the content check refuses, how the simulator is read, and which file holds each number.

Every word a bird says is data, in `apps/any-other-business/core/src/content/`. The rules in `core/src/rules` read it; no
motion is mentioned by name in the rules.

| What | How many | Where |
| --- | --- | --- |
| One-offs | 200 | `motions/one-offs/<regular>.json` |
| Running stories | 100 motions in 25 stories | `motions/stories/<story>.json` |
| Seasonal, each tied to its months | 30 | `motions/seasonal.json` |
| Rare | 20 | `motions/rare.json` |
| Regulars, endings, facts, front pages, closing lines | 15, 22, and so on | `regulars.ts`, `endings.ts`, `facts.ts`, `headlines.ts`, `closing-lines.ts` |

## Who wrote them

The owner wrote 24, in the spec. **The other 326 are a first draft written by Claude, in one sitting, and nobody has laughed
at them yet.** They follow the house style in the spec. Treat them as a full deck to play with and cut from, not as finished
writing. Step one of the build order is still the one that matters: print some, read them aloud, and count the laughs.

```bash
pnpm --filter @ld/any-other-business-core read-aloud kev
```

## Adding or changing one

A motion is a short block of JSON: who asks, what they say, what the minutes call it, and what each answer moves, sets and
leads to. `types.ts` explains every field.

1. Give it an `id` nobody has used, even in a motion since removed. The save remembers motions by id.
2. Run the check. It names the motion and says what is wrong.
3. After about 20 changes, run the simulator.

```bash
pnpm --filter @ld/any-other-business-core check:content
pnpm --filter @ld/any-other-business-core simulate
```

`check:content` refuses text that is too long for the card, straight quotes, a repeated id, a follow-up that does not exist, a
fact nothing sets, a choice that moves nothing, and a deck that leans towards one end of a meter. The unit tests run the same check, so
`pnpm review` and CI do too. Removing a motion is safe: a term stuck on it is put down when the game opens.

## The balance

The simulator plays 5,000 terms for each of the spec's four made-up players and prints how many are still in the chair
after each month, beside the spec's chart. The target is five points either way.

| Player | Furthest from the chart | Lasts, in the middle | Finishes the year, stories included |
| --- | --- | --- | --- |
| Guessing | 6 points, in one month | 15 motions | 0.1% |
| First-timer | 3 points | 30 motions (the spec says 31) | 14.3% (the spec says 14%) |
| Regular | 1 point | 41 motions | 34.8% |
| Expert | 3 points | 48 motions | 51.6% |

No meter ending is over a third of anybody's losses. These are models, not people: check them against the first ten testers.

## Where the numbers are

| Number | Where |
| --- | --- |
| Motions a month, monthly multiplier, when a drag shows dots or decides, by-laws kept, when The Echo comes out | `core/src/config.ts` |
| What each answer moves | The motion's own JSON |
| What the content check allows | `core/src/check/content.ts` |
| The simulated players and the spec's chart | `core/src/check/simulate.ts` |
