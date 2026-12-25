# Mother Dough

Feed a sourdough starter, name him, and give half of him away. What it is and why:
[docs/products/mother-dough](../../../docs/products/mother-dough/README.md).

## Run it

From the repo root, with nothing else running (a made-up family, and a pretend shop that charges nothing):

```bash
pnpm --filter @ld/app-mother-dough dev
```

`/gift/DOUGHLNE` is a friend's link with a piece behind it. `/gift/TOOLATE2` is one somebody has already opened.

Against the real server, in three terminals:

```bash
pnpm db:dev
pnpm --filter @ld/api-mother-dough dev
VITE_DATA_MODE=live pnpm --filter @ld/app-mother-dough dev
```

Set `ALLOW_TIME_TRAVEL=1` on the api and it takes the time from an `x-debug-now` header, so nobody has to wait for him to
double.

## Where things are

| Part | Where |
| --- | --- |
| The rules and every number | `../core` (`numbers.ts`) |
| The jar | `src/components/art`. The icon is drawn from the same outlines (`../brand/build.ts`) |
| His save, on this phone | `src/lib/save/game.ts` |
| The copy the server keeps | `src/lib/family/jar-copies.ts`, through the outbox |
| The real family and the made-up one | `src/lib/family/family.live.ts`, `family.mock.ts` |
| The game's clock | `src/lib/clock.ts`. Nothing else reads the time |

## Check it

| Check | Command from the root |
| --- | --- |
| Unit tests | `pnpm --filter @ld/app-mother-dough test:unit` |
| Phone smoke journey, as CI runs it | `pnpm --filter @ld/app-mother-dough test:e2e:smoke` |
| Every browser test, with accessibility, on three sizes | `pnpm --filter @ld/app-mother-dough test:e2e` |
| Regenerate artwork | `pnpm --filter @ld/app-mother-dough brand:build` |

## Playtest build

The offline build (see "Test APKs" in the repo's `AGENTS.md`) keeps his jar on the phone and adds playtest tools to
Settings, which skip time on.

## Before a store release

- The web address, as `hostname` in `app.meta.ts`: a gift is a link to it.
- The api's address for each environment in `app.meta.ts`, and the store pages, RevenueCat keys and privacy and terms
  pages in `.env.production` (see `.env.example`).
- The eleven founders that are still drafts, in `../core/src/family/founders.ts`.
- `store-notes/<version>.md` (see `store-notes/README.md`).
