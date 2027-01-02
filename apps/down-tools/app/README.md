# Down Tools

An idle digging game: a hole that digs itself from a back garden to the other side of the world, faster when it is tapped,
with a crew to hire and Dave to overtake. Everything is saved on the device; there is no api and no sign-in. Product
documents are in `docs/products/down-tools/`.

## Run

```bash
pnpm --filter @ld/app-down-tools dev          # a phone-sized window, portrait
pnpm --filter @ld/app-down-tools test:unit
pnpm --filter @ld/app-down-tools test:e2e     # the full suite, on your machine
```

## Where things are

- Rules: `../core` (`@ld/down-tools-core`): digging, tapping, spending, finds, places, Dave, time away, filling in and the
  save format. Pure and deterministic. `pnpm --filter @ld/down-tools-core pacing` plays it with a pretend player and prints
  when each thing happens. How it all fits together: `docs/products/down-tools/reference/rules.md`.
- `src/lib/game`: the one game session (clock, taps, purchases, saving) that the screen reads, and how figures are written.
- `src/lib/scene`: the hole, in three.js. `stage.ts` is the way in: it is handed what the session says and draws it. The
  models come packed from `../art` (`public/models`), and the earth is a shader (`ground-shader.ts`) over one picture of
  soil. Nothing in it decides anything about the game.
- `src/lib/words`: every word: finds, places, what people say, the shop.
- `src/features/hole`: the figures, the tap surface, the hurry bar, the news and what people say. `src/features/panel`:
  the five tabs. `src/features/report`: time away, the other side, a save that cannot be read. `src/features/settings`.
- `src/assets/pictures.webp`: the pictures on the buttons, taken of the same models by `../art/pictures.py`.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: Settings has playtest tools (add time or money, go to any place in the hole, a
frame-rate readout). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See
"Test APKs" in the repo's `AGENTS.md` for the playtest APK.
