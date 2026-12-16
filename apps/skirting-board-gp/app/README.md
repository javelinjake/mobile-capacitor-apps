# Skirting Board GP

An idle toy racing game: a circuit round the skirting boards of a house, room by room. Everything is saved on the
device; there is no api and no sign-in. Product documents are in `docs/products/skirting-board-gp/`.

## Run

```bash
pnpm --filter @ld/app-skirting-board-gp dev          # a phone-sized window, portrait
pnpm --filter @ld/app-skirting-board-gp test:unit
pnpm --filter @ld/app-skirting-board-gp test:e2e     # the full suite, on your machine
```

## Where things are

- Rules: `../core` (`@ld/skirting-board-gp-core`): settlement, upgrades, Moving Day, the track's shape and the save
  format. Pure and deterministic. `pnpm --filter @ld/skirting-board-gp-core pacing` prints how long everything takes.
- `src/lib/session`: the one game session (clock, commands, saving) that every screen reads.
- `src/lib/race`: the three.js house, track and cars, drawn from the session's snapshots.
- `src/features`: the HUD, the dock and its sheets, the return summary and Settings.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: Settings has playtest tools (skip time, fill the field, force a quality
level, a frame-rate readout). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in
it. See "Test APKs" in the repo's `AGENTS.md` for the playtest APK.
