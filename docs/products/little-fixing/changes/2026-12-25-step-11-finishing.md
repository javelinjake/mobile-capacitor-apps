# Step 11: finishing

Status: building
Size: medium
Priority: 12
Summary: Balance the whole year with the simulator, check it for everybody, listen to it, play it on phones, and get it ready for the stores.

Every step checks itself. This is the whole thing at once.

## Targets

**Built.** `pnpm --filter @ld/little-fixing-core simulate` plays every kind of player, among them one who only does repairs, one who does every side quest, one who always presses the lazy button, one who does half the boxes, one who builds the plans and one who does the lot. It fails when one of these is missed. The targets are in `core/src/simulate/targets.ts`.

| What | Target |
| --- | --- |
| The free month | 50 to 75 minutes for somebody new who plays along, with something to do on all seven days |
| The light comes on | In November, days 43 to 52, for every kind of player |
| Every game finishes | All of them, for every kind |
| Days with something new to do, up to the ending | 9 in 10, and never two empty ones running |
| Repairs, house jobs, side quests and village jobs open at once | 3 to 9, on 8 days out of 10, for somebody who goes down the line |
| The same skill three jobs running, with another job open | Never |
| Time walking | Under a third, for somebody who does a bit of everything |
| Time on any one activity, up to the ending | Under a quarter |
| Longest wait with nothing at all to do | 10 minutes, and the bed offers to skip it |
| Everything that costs money can be bought | By day 45, by somebody who does half the boxes |
| The last printer you can buy | Busy a quarter of the time or more, for somebody who buys every printer and has the plates filled for them |
| Always pressing the lazy button | Still finishes, no more than 6 days later |
| Doing every side quest | No later than doing none, by more than 3 days |

Five of them say who they are about, because as first written they could not hold for everybody:

- **May** is about somebody new who plays along: 72 minutes, or 73 for somebody who never misses a kerb day. Seeing to every card on the notice board, or every favour, makes it 75 to 77, and doing the lot about 80. It is 85 for somebody who picks the wrong plastic every single time, because everything is printed twice. The cards and the favours could wait until June, and then all but the last two would be inside the 75. They stay, because they are part of what is free, and nobody has to do them.
- **Three to nine open** is four days in five for somebody who goes down the line. Somebody who stays at home has nothing open on a day or two a week because they have done it all, and somebody who does the lot is left with ten or more near the ending, because they have not.
- **Walking** is over a third for whoever leaves out the boxes or the bike. They walk about as far as anybody else, with less in between.
- **One activity** is counted up to the ending. After it, somebody building the plans spends 26% of the whole game at the plates, because the plans are printing.
- **The last printer** is busy 12% of the time for somebody who packs every plate tightly, because they need fewer plates, and about 40% for somebody who does not. The test used to want every printer busy on one day in eight. It still does for all the others. For the very last one it wants one day in ten from somebody who packs tightly, and the quarter from somebody who has the plates filled for them.

**There is nothing to spend money on after the last plan.** The village goes on paying £400 or £500 a day to somebody who does everything, for as long as they play. No price or number of boxes puts that right: it wants something worth paying for again and again. That is now a printer for somebody else, in [step 10](2026-12-25-step-10-after-the-light.md).

In 200 games for each of the 27 kinds, every target but one was held. Somebody who always picks the wrong plastic was left, once, with nothing but jobs about the fit, on day 23. The bench ends at the station and the candyfloss guard changed places for that, days 25 and 23, and that player has been through 200 games since. Then the notice board and the missing knight went back to May, where they had always been, and the shelf for swapping books came forward to day 9. Everybody has been through 20 games since that. All 200 are to be played again at the very end.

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
