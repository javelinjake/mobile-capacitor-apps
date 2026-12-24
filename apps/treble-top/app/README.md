# Treble Top

Flick real darts with your thumb, and break the rules of the board as you go. Nine matches across three pubs, a landlord with a house rule at the end of each, and a beer mat to pick after every win. Product documents are in `docs/products/treble-top/`.

## Run

```bash
pnpm --filter @ld/app-treble-top dev             # with pretend mates and a pretend purchase; no server needed
pnpm --filter @ld/app-treble-top test:unit
pnpm --filter @ld/app-treble-top test:e2e        # the full suite, on your machine
pnpm --filter @ld/treble-top-core simulate       # how three simulated players get on, 500 runs each
pnpm --filter @ld/treble-top-core simulate mats 3000 low fat   # what a mat is worth
```

Mates’ tables for real, with `VITE_DATA_MODE=live`: `pnpm db:dev`, then `pnpm --filter @ld/api-treble-top dev`.

On a keyboard: the arrow keys move the sight, and with Tap to throw on, Space throws.

## Changing how it feels

Every number is in `../core/src/numbers.ts`: the throw, the board, the targets and what each mat is worth. Change one, run `simulate`, and check three things: a beginner wins match one in 85% to 95% of runs, a regular picking at random wins 15% to 30% of runs, and no mat adds more than twice what the middle one does.

## Where things are

- Rules: `../core` (`@ld/treble-top-core`). `throw` reads a finger’s path, `board` says what a spot scores, `mats` and `landlords` are data with small hooks, `run` puts them together in one fixed order, `tonight` is the shared run, `cabinet` and `save` are what is kept, `words` is every line the game says, `players` are the simulated ones. Pure, with no React.
- `src/components/throwing`: the board, the sight, the darts, and reading a finger. `src/features/run`: a run, from the landlord to the door.
- `src/features/{home,first,cabinet,tonight,unlock,settings}`: the other screens. None of them knows about another: addresses are in `src/lib/places.ts`.
- `src/lib/save`: the one save, written after every dart. A closed app opens on the same dart.
- `src/lib/tables`: mates’ tables. A score goes through the outbox, so one thrown with no signal arrives later.
- `src/lib/sounds`: every sound, made in code. `src/lib/services`: the shop, the counts and speaking. `src/lib/clock.ts`: the only place that asks the phone what day it is.
- `../api`: the tables, and nothing else. It throws a night’s darts again by the same rules before it takes a score.

## The purchase

One purchase, an entitlement called `whole_game`: the other two pubs, all 40 mats, and tonight’s run every night. The price on the button is the store’s. A live build with no RevenueCat key does not offer it (`.env.example`).

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, pretend mates (join the table `BULLSEYE`), and playtest tools in Settings. `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
