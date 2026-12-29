# The Queue

An idle game about waiting. Three people are outside a door; about five hours later the queue goes round the world and
you're at the front. Everything is saved on the phone: there's no api, no accounts and no ads.

What it should do, every word in it and all 15 designs are in `docs/the-queue/`. What only a person can do before it
ships is in `docs/the-queue/LEFT-TO-DO.md`.

## Run

```bash
pnpm --filter @ld/app-the-queue dev            # open it at 390 x 844
pnpm --filter @ld/app-the-queue test:unit
pnpm --filter @ld/app-the-queue test:e2e       # the full suite, on your machine
pnpm --filter @ld/the-queue-core simulate      # the 11 players, against the spec's table
```

## Where things are

- Rules: `../core` (`@ld/the-queue-core`). Plain functions with no React, no clock and nothing random inside. Every number
  worth tuning is in `../core/src/numbers.ts`, and every word is in `../core/src/content` and `../core/src/words`.
- `src/lib/game/session.ts`: the one running game. It asks the rules what time has done, ten times a second, and saves.
- `src/features/queue`: the queue itself. `scene/layout.ts` decides where everybody stands.
- `src/components/person-shapes.ts`: the one person, the door and everything people carry. The icon is made from them too.
- `../brand/build.ts` draws the icons and launch screens: `pnpm --filter @ld/app-the-queue brand:build`.

## Testing panel

In development and test builds, Settings ends with a Testing panel: speed time up 60 or 600 times, jump to any place, add
money, pretend to be away eight hours, or start from the very beginning. A release build has none of it: the build fails if
any of it is left (`devOnly` in `vite.config.ts`).
