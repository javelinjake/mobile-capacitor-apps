# Step 11: finishing

Status: building
Size: medium
Priority: 12
Summary: Balance the whole year with the simulator, check it for everybody, listen to it, play it on phones, and get it ready for the stores.

Every step checks itself. This is the whole thing at once.

## Targets

`simulate` plays each kind of player 200 times, with three new kinds: one who only does repairs, one who does every side quest, and one who always presses the lazy button. It fails when one of these is missed.

| What | Target |
| --- | --- |
| The free month | 50 to 75 minutes for somebody new, with something to do on all seven days |
| The light comes on | In November, days 43 to 52, for every kind of player |
| Every game finishes | 200 of 200, for every kind |
| Days with something new to do, up to the ending | 9 in 10, and never two empty ones running |
| Repairs, house jobs, side quests and village jobs open at once | 3 to 9, on 8 days out of 10 |
| The same skill three jobs running, with another job open | Never |
| Time walking | Under a third |
| Time on any one activity | Under a quarter |
| Longest wait with nothing at all to do | 10 minutes, and the bed offers to skip it |
| Everything that costs money can be bought | By day 45, by somebody who does half the boxes |
| The last printer you can buy | Busy a quarter of the time or more, or it is not sold |
| Always pressing the lazy button | Still finishes, no more than 6 days later |
| Doing every side quest | No later than doing none, by more than 3 days |

A real person takes longer than the simulator, which never gets lost. Time five real players for May, and for one month after it, and use that to say how long the game is. Do not guess it for the stores.

## For everybody

Go through each new page with this list, and write down what was checked in `health/`.

- Works with one thumb, with the keyboard, and with a screen reader reading what is on the bench.
- Everything with timing in it has a way without, and "Steady hands" picks that way everywhere.
- Colour is never the only sign: plastics, prizes, blocks and wires have a shape or a word too.
- Text at the largest size fits every new page, both ways up, on the smallest phone.
- "Steady lights" stops everything new that moves by itself.
- Vibration only on a tap.

## Sound

Made from arithmetic, as the rest is. New: the nozzle on the bed, a gear turning and one jamming, a block going down, a parcel being opened, rain on four roofs, the railcar, the mill, the cable car, and the tunes a little slower and lower in the dark months, made from the ones there are.

## Checks

- `pnpm review` and the build.
- The full browser suite, on phone and tablet, both ways up. The smoke test stays at the first morning: nothing else is added to it.
- The two robots play all of year one, from a new save and from a save made before step 2.
- `pnpm lighthouse little-fixing`.
- On a real Android phone and a real iPhone: heat and battery over half an hour, how fast it opens with a full save, and the size of the app.
- **Watch the size of the picture sheets.** Months and nine rooms are the most new art. Only the place you are in, this month, is painted.

## For the stores

- New pictures and words: the game in the store pages now is a smaller one.
- One changeset a step, then the release as in [native release](../../../native-release.md).
- Hold the closed test until steps 1 to 4 are in.

## Done when

Every target holds, the health check says `pass`, and five people who have never seen it have played May and each talked about a different part of it.
