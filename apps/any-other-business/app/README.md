# Any Other Business

A swiping game about England's pettiest parish council. Approve or reject each motion, keep four meters away from both ends, and try to last from May to April. Everything is saved on the device; there is no api and no sign-in. Product documents are in `docs/products/any-other-business/`.

## Run

```bash
pnpm --filter @ld/app-any-other-business dev          # a phone-sized window, portrait
pnpm --filter @ld/app-any-other-business test:unit
pnpm --filter @ld/app-any-other-business test:e2e     # the full suite, on your machine
```

## Where things are

- Rules and every word anybody says: `../core` (`@ld/any-other-business-core`). `rules` is the game, `content` is the
  motions, endings and front pages, `save` is what is kept, and `check` is the content check and the simulator. Pure, with no
  React.
- `src/pages/MeetingPage.tsx`: a whole term is one address, `/meeting`. It shows a motion, the minutes, The Echo or the
  ending, whichever the save says, so Back never undoes a vote.
- `src/features/meeting`: playing. `use-card-drag.ts` turns a finger into a vote, `use-voting.ts` plays a vote out before
  the next motion can be touched, and `MotionCard.tsx` is only a picture.
- `src/features/{title,minutes,echo,dismissed,endings,regulars,ballot,settings}`: the other screens. None of them knows
  about another: addresses are in `src/lib/places.ts`.
- `src/components/birds` and `src/components/pictures`: every drawing, in code. The Echo's share picture uses the same ones.
- `src/lib/play.ts`: everything a player can do, in one file. It asks `core` for the answer, saves it and counts it.
- `src/lib/save`: the one save. `src/lib/services`: the shop and the counts. `src/lib/sounds`: every sound, made in code.

## The purchase

The first term is free. After it, “Stand again” opens the ballot paper: one purchase, an entitlement called `full_game`, for
every term after that. The price on the button is always the store's. A build with no RevenueCat key does not offer it and
says so (`.env.example`).

## Sound

Sounds are drawn into memory the first time they are needed. On an iPhone they should follow the silent switch, which
nobody has checked on a phone yet. Android has no
silent switch for games, so there the Sound setting and the volume buttons are what there is.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: a pretend purchase, and playtest tools in Settings (skip to the
minutes, let the ducks nearly win, find every ending, give the purchase back, start again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code
is left in it. See "Test APKs" in the repo's `AGENTS.md` for the playtest APK.
