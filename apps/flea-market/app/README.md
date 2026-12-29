# Flea Market

Put two teaspoons together and you’ve got a teacup. Sell it to somebody who’ll argue about the price, and use the money to mend the market hall. Product documents are in `docs/products/flea-market/`.

## Run

```bash
pnpm --filter @ld/app-flea-market dev             # with pretend neighbours and a pretend purchase; no server needed
pnpm --filter @ld/app-flea-market test:unit
pnpm --filter @ld/app-flea-market test:e2e        # the full suite, on your machine
pnpm --filter @ld/flea-market-core robots         # six ways of haggling, 200 whole games each
```

Sunday tables for real, with `VITE_DATA_MODE=live`: `pnpm db:dev`, then `pnpm --filter @ld/api-flea-market dev`.

## Changing how it feels

Every number is in `../core/src/numbers.ts`, except what each person is like (`people/people.ts`) and what each job costs and changes (`goods/jobs.ts`). Change one, run `robots`, and check three things: somebody who has learned the people opens the doors in 40 days or fewer, taking every first offer takes 60 or fewer, and starting at double takes longer than asking a fifth over. The tests fail if any of them stops being true.

A change to the rules that would make a Sunday come out differently needs a new number for `RULES`. The server refuses a Sunday played by other rules.

## Where things are

- Rules: `../core` (`@ld/flea-market-core`). `day` is a market day and the haggling, `goods` the things and the jobs, `people` the twelve and everything they say, `sunday` the fair and its tables, `save` what is kept, `words` how things and people are written about, `robots` the ones that play whole games. Pure, with no React.
- `src/features/stall`: the stall and the haggling. `src/features/night`: packing up and paying for a job.
- `src/features/{home,hall,doors,notebook,found,sundays,unlock,settings}`: the other screens. None of them knows about another: addresses are in `src/lib/places.ts`.
- `src/components/hall`: the one picture of the hall, with a switch for each job. `src/assets/{things,people,hall}`: the drawings.
- `src/lib/save`: the one save, written after every tap. A closed app opens in the middle of the same argument.
- `src/lib/tables`: Sunday tables. A go is sent through the outbox, so one played with no signal arrives later.
- `src/lib/sounds`: every sound, made in code. `src/lib/services`: the shop and the counts. `src/lib/clock.ts`: the only place that asks the phone what day it is.
- `../api`: the tables, and nothing else. It plays a Sunday again by the same rules and works out the takings itself.

## What a player must never find out

The most somebody will pay (`top`) and how much patience they have left. A day is sealed outside `core`: the app can only look at it through `lookAt`, which leaves both out. Never pass either to a component, a label or a count. `core/tests/secrets.spec.ts` and `tests/unit/stall.spec.tsx` check it.

## The purchase

One purchase, an entitlement called `whole_game`: the last eight jobs, the pictures, the last four people and every Sunday. The price on the button is the store’s. A live build with no RevenueCat key does not offer it (`.env.example`).

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, pretend neighbours (join the table `BARGAIN`), and playtest tools in Settings. `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See “Test APKs” in the repo’s `AGENTS.md` for the playtest APK.
