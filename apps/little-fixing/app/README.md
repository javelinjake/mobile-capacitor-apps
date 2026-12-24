# Little Fixing

A walk-around game: everything in the village is missing a small part, and you have a 3D printer. There is no api and no sign-in. Product documents are in `docs/products/little-fixing/`.

## Run

```bash
pnpm --filter @ld/app-little-fixing dev          # turn the window from tall to wide to turn the phone
pnpm --filter @ld/app-little-fixing test:unit
pnpm --filter @ld/little-fixing-core test:unit
pnpm --filter @ld/app-little-fixing test:e2e     # the full suite, on your machine
```

On a keyboard: arrows or WASD to walk, Z for A, X for B.

## Where things are

- Rules: `../core` (`@ld/little-fixing-core`). Jobs, printing, money, days, the map, the clock and the light, and everything anyone says. Plain functions of a save, with no Phaser, React, clock or dice of their own. Every part, place and price is in `src/rules/village.json`.
- `src/game`: the game while it runs. `session.ts` holds the one save and is the only thing that calls the rules. `walker.ts` moves you from tile to tile, and `thumbs.ts` turns every kind of button into one held direction.
- `src/world`: Phaser. It reads the session every frame and draws it. The art is painted in code (`art/`), once, onto small canvases. It takes no touches.
- `src/features`: React. The buttons, the handheld round the little screen, the speech and the pages.
- `src/lib/layout.ts`: where everything goes, both ways up. One art pixel is always a whole number of the phone's own pixels.
- `src/lib/prefs.ts`: the Controls page's choices, kept on the phone.

The canvas is the same element whichever way up the phone is, so turning it never restarts the game. Keep it that way: `VillageWindow` must stay at the same place in `PlayPage`.

## Builds

There is no mock data and nothing to call, so a build needs no `VITE_` variables. See "Test APKs" in the repo's `AGENTS.md`, and leave out the two mock variables and `VITE_DATA_MODE`.
