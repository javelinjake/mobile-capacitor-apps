# The season: how it works

Summary: The rules of the twelve rooms, race day, medals, perks and moving day, how long a season takes a pretend player, and which file holds each number.

## The loop

Earn coins, build the next circuit, win its first race, move in to the next room. The big button above the turbo bar
always shows the one next step: a circuit to save for, or race day.

Rooms in order: bedroom (four circuits, ending in the hallway), landing, study, kitchen, lounge, front hall, garage,
garden, loft, conservatory, club night, House cup. After the cup: [the tour](tour.md).

## Race day

Four cars: the player's number 04 against Dot (71), Marlow (88) and Pip (05). Dot is always the quickest of the three.

- **Nothing is left to chance.** The same plan at the same team level always gives the same time. The time comes from the
  real circuit: its straights, bends, climbs and what is on the road.
- **The plan** is a set-up (speed, control or range) and, after the bedroom, the room's own choice. The race sheet shows
  what the lap is made of, so the choice can be worked out.
- **Team level** is every part bought, added up. Each race is pitched at a level. Each level over or under changes the
  car's speed by 0.6%.
- **Tapping** during the race pushes the car: up to forty taps, worth 4%. Taps still pay coins.
- **Losing costs nothing.** The result says where the time went and the one thing to change.
- Closing the app during a race loses that race only. "Skip to finish" gives the result at once with the taps so far.

The best plan at the pitched level beats Dot by 0.4%, so it wins gold without tapping. Marlow is 3.5% and Pip 8% behind the
best plan. `pnpm --filter @ld/skirting-board-gp-core races` prints every plan for every race: each set-up is best in 9 to
14 of the 36, and every room choice is best in at least one.

## What winning gives

- **Medals:** gold, silver and bronze for the first three. A better one replaces a worse one and pays the difference.
- **A perk for each room**, with its first race:

| Room | Perk |
| --- | --- |
| Bedroom | The turbo fills in 28 taps, not 40 |
| Landing | The crew can buy parts |
| Study | Moving day |
| Kitchen | Loose batteries pay ×2 |
| Lounge | The crew adds 4 taps a second |
| Front hall | The turbo lasts 12 seconds, not 8 |
| Garage | One tap in 10 is lucky, not one in 20 |
| Garden | Race prizes pay ×2 |
| Loft | Laps pay 50% more |
| Conservatory | The turbo runs cars at ×4, not ×3 |
| Club night | Two days of earnings while away, not one |
| House cup | Everything pays ×2 |

- **Looks for the player's own car:** nine paints for rooms won, seven bodies for golds. None is quicker. The tour has more.

## Moving day

Won in the study. Coins, parts and extra cars go; rooms, medals, looks and perks stay. Laps become blueprints, each worth
10% more on everything. The first takes 10,000 laps, the second 20,000 more, and so on, counted over every lap ever run.
A dot appears on the trophy when a move would earn at least five, and as many again as the player has. It is never
needed: a player who never moves still wins the cup.

## How long it takes, simulated

`pnpm --filter @ld/skirting-board-gp-core season`. These are pretend players, not evidence that anyone enjoys it.

| Player | Landing | Kitchen | Garden | House cup won |
| --- | --- | --- | --- | --- |
| Three visits a day | 8 h | 8 h | 40 h | Day 14, with three moves |
| Three visits a day, never moves | 8 h | 8 h | 40 h | Day 31 |
| One short visit a day | Day 1 | Day 2 | Day 5 | Day 20, with three moves |
| One sitting without stopping | 14 min | 43 min | 14 h | Not in the time simulated |

## Where the numbers are

| What | File in `apps/skirting-board-gp/` |
| --- | --- |
| Circuit prices and pay, perks, prizes, moving, the crew's share | `core/src/balance.ts` |
| Races, set-ups, room choices, rivals, pushing | `core/src/career/config.ts` |
| Paints and bodies, and what each takes | `core/src/looks.ts` |
| Circuits and furniture | `core/src/track/rooms.ts`, `circuits.ts` |
| Every word about rooms, races, choices and perks | `app/src/lib/career/words.ts` |

## Trying it quickly

The playtest build has "Skip to the …" in Settings, under Playtest tools. It puts the game at the next room with a team
ready for its first race. "Win this house" wins the season.
