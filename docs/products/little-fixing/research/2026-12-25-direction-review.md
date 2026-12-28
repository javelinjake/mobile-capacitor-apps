# Little Fixing: product review and direction, 25 December 2026

Summary: Pokémon or Stardew? Stardew's shape, with each new place teaching a new printing skill. The village is lovely, but almost all 60 repairs play the same way.

Reviewed at `82f3559` (the branch of pull request 28). Nothing in the game was changed.

## The answer

**Go the Stardew way: a day with several different things to do, in a village that keeps changing. Do not add creatures or battles.**

Take two ideas from the Pokémon side, because they fit what is here:

- **Each new place teaches one new skill**, and ends with a bigger job that needs it.
- **A collection worth finishing.** The 60 hooks are already that.

But the genre is not what makes it feel samey. The printing is. Today you choose a plastic and wait. The 3D printing should be the part you play, and it should grow as the village opens.

## What was done

- Read the rules, the story, the balance simulator, the app's making and stall pages, and both playtests.
- Played the first morning in a desktop browser and looked at 14 places, the making pages, the notebook and a stall evening. No faults seen.
- Ran the unit tests: 622 in `core` and 988 in `app`, all passing.
- Ran the balance simulator, and a one-off script on top of it to see where the time goes. The simulated player never dithers or gets lost, so a real person will take longer.

## What is good, and should not change

- **It feels like one place.** The art, the light and the writing belong together, and the writing is funny.
- **Repairs show.** What was broken works afterwards, in the world, for good.
- **The story lands.** The ending uses things the player has been doing since the first morning.
- **Nothing to fail.** It is the promise of the game, and rare.
- **It is safe to change.** The rules are separate from the screens, and a simulator plays whole games in seconds. Most ideas below can be tried as numbers first.

## Why it feels the same

| What | Measured |
| --- | --- |
| Repairs that follow the same steps (hear, measure, pick a plastic, wait, carry, fit) | nearly all of the 60 |
| Clues whose words point straight at the right plastic | 58 of 60 |
| Games finished when the wrong plastic is picked **every time** | 40 of 40, about 40 minutes longer |
| Days with no repair to do | 46% |
| Online orders in a game, each a reprint with nothing to decide | about 385 |
| Stall evenings, the one activity that plays differently | about 2, the first near day 13 |

Where a simulated player's 2.8 hours go:

| Walking | Feeding printers | Measuring | Waiting | Buying | Fitting | Talking | Going to bed | Posting | The stall |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 39% | 15% | 11% | 10% | 7% | 6% | 5% | 5% | 2% | 1% |

1. **The plastic is a word match.** "It lives outside, in the sun and the rain" sits above a button that says "Sun and weather". It is learnt in the first few jobs and never gets harder.
2. **The wrong plastic hardly matters.** It fits, pays and opens the way, then cracks five to nine days later. That is kind, but there is nothing funny to see and nothing to learn.
3. **Measuring cannot go wrong.** You slide until the jaws touch, and only then does the button light. It is a nice feeling the first ten times. There are 105 sizes.
4. **The print is a timer.** Which way up, how tight, what shares the plate and what goes wrong are the interesting parts of 3D printing, and none of them are in the game.
5. **Repairs come in lumps.** Everybody waits three mornings between requests and everybody starts on day 1, so they all ask together: about eight on day 1, none on days 2 and 3, eight on day 4.
6. **Orders are the most common job and have no choice in them.** Helpers later take away even the pressing.
7. **The stall has one right answer.** "Tell them whose it was" always sells, at full price, and brings another order on Monday. The ticket price sells about half the time. A fifth off sells about eight times in ten.
8. **Growing the business adds more, not different.** Another printer, a bigger bag. The pier and the works play the same as the high street.
9. **After the ending** people only ask for another copy.

The 25 December playtest said the same from the player's side: too much of a straight line, and could there be several things to make when you want. Finding your own jobs fixed the order you do things in. It did not change what you do.

## Pokémon or Stardew

| | Pokémon style | Stardew style |
| --- | --- | --- |
| Main thing you do | Collect, train, battle | Choose how to spend the day |
| Fits "nothing to fail" | No. A battle needs a loser | Yes |
| Fits the story and 20 people | Mostly wasted | It is what they are for |
| Keeps 3D printing at the centre | Printing becomes how you get creatures | Printing becomes several different jobs |
| New work | Creatures, moves, battles, balance: a second game | New jobs in places that exist |
| Risk | Our own rule is nothing from Nintendo, and Nintendo is in court over creature games | Can turn into chores if the jobs are dull |

Two outside checks:

- **The closest warning is Assemble with Care**, a pretty, well-written repair game. Reviewers liked the look and the story and called the repairs repetitive and unchallenging. Little Fixing is open to the same review today.
- **3D print shop games are arriving on Steam** (Print In Progress, 3D Printer Manager and others). They are about running a shop. None found was a story in a village, or on phones. More shop would move towards them. The village is what they lack.

## What to add

One skill per place. The first job teaches it, a few use it, and the last job in the place is a bigger one that needs it. Not every job uses every skill, so no two jobs in a row need feel alike.

| Place | New skill | What you decide | When you get it wrong |
| --- | --- | --- | --- |
| High street | **Plastic** (there now) | Read what a plastic does, not a label that repeats the clue | You see it: a droopy flap, a bendy hook |
| Harbour | **The fit** | How much room to leave. A handle that turns needs some, a cap that stays on needs little | It rattles, or needs a mallet. Sand it or print again |
| Allotments | **Filling the plate** | Turn and pack pieces so more is done by the time you are back. Tall pieces take longer | It takes longer. Nothing is lost |
| Pier | **Which way up** | Prints snap along their layers, so lay a hook the way it is pulled | It snaps in a silly way. Print it the other way |
| Station | **No hole to measure** | Work it out from the other half, an old photo or a drawing | It nearly fits. Change it and try again |
| Works | **Things that move** | Several parts that must turn together. Try it, watch it, change one | It jams, and you can see where |
| Lighthouse | **All of it** | One last job that uses everything | As now, nothing to fail |

Why these:

- **They are real 3D printing**, so the game gets closer to its subject as it goes on.
- **Filling the plate fixes the biggest number.** The 385 orders become a small puzzle you can do well or lazily.
- **Mistakes become jokes.** Nothing to fail stays true: a poor print costs a little plastic and gives somebody a funny line.

Anything with timing in it needs a steady version or a skip, as the access options have now.

Make days differ as well:

- **Spread out who asks.** Tried in the simulator: waiting each person one to three mornings, instead of three for everybody, took days with no repair from 46% to 10%. The game got about three days shorter, and nobody waited more than 20 minutes between repairs.
- **Give the week a shape.** The stall from the first or second Saturday, and one other regular thing midweek.
- **Make the stall a choice.** Each answer should be best for somebody: a neighbour wants the story, a visitor wants a bargain, a collector wants the ticket. You tell by looking and listening.
- **Print what you like.** For the stall, for a present, for your own room.
- **Months after the ending**, each wanting something different. Not before the rest works.

## Order of work

| Step | What | Size | Stop and ask |
| --- | --- | --- | --- |
| 1 | Spread out who asks, make the stall a choice and open it sooner | small | Does each day have something in it? |
| 2 | The fit, in the harbour | medium | **On a phone: does the harbour feel different from the high street?** |
| 3 | Filling the plate, for orders first | medium | Do people pack a plate when they do not have to? |
| 4 | Which way up on the pier, and mistakes you can see | medium | |
| 5 | New kinds of job at the station and the works | large | |
| 6 | The week, then the months after the ending | large | |

If step 2 does not make the harbour feel different, stop there and rethink. The rest rests on the same idea.

Hold the store pages and the closed test until step 3 is in. The first thing testers will say is known already.

## Not checked

- No real phone, and no real players. "Samey" is my reading of the rules, the numbers and the two playtests.
- The whole game was played by the simulator, not by hand.
- The browser tests, `pnpm review`, Lighthouse, a screen reader, Safari and the iOS build were not run for this review.
- This is a review of the game, not of the code in pull request 28.
- How much Stardew's variety explains its success is judgement, not something a source here proves.

## Sources

- Assemble with Care: [Prima Games](https://primagames.com/gaming/assemble-with-care-review-ambient-busywork), [Metacritic](https://legacy.prod.metacritic.com/game/ios/assemble-with-care), [player reviews summed up](https://vaporlens.app/app/1202900/assemble_with_care.md)
- 3D print shop games: [Print In Progress](https://steambase.io/games/print-in-progress/info), [3D Printer Manager](https://store.steampowered.com/app/2498780/3D_Printer_Manager)
- Nintendo and creature games: [GamesRadar](https://www.gamesradar.com/games/survival/as-palworld-lawsuit-drags-on-nintendo-tries-and-fails-to-secure-another-patent-on-monster-capturing-mechanics/), [PC Gamer](https://pcgamer.com/games/survival-crafting/nintendos-legal-battle-with-palworld-looks-shakier-than-ever-it-may-only-get-usd30-000-chump-change-if-it-wins-at-all/)
