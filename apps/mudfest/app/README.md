# Mudfest

Run a music festival for one long wet weekend: book the bands, put the loos somewhere sensible, open the gates, and shove the
mud about. Drawn in 3D and saved on the device; there is no api and no sign-in. Product documents are in
`docs/products/mudfest/`.

## Run

```bash
pnpm --filter @ld/app-mudfest dev          # a phone-sized window, portrait
pnpm --filter @ld/app-mudfest test:unit
pnpm --filter @ld/app-mudfest test:e2e     # the full suite, on your machine
pnpm --filter @ld/mudfest-core robots 4 0  # pretend organisers: 4 weekends each on field 0
```

## Where things are

- Rules: `../core` (`@ld/mudfest-core`): the crowd, lines, mud, tractor, slide, crews, trouble, stars and the save. Pure and
  the same every time for the same seed. Every number is in `../core/src/config.ts`. Run `robots` after changing one.
- `src/lib/game`: the one festival (clock, taps, saving) that every screen reads. `festival.ts` is the session, `live.ts`
  works out the one line at the bottom, `poster.ts` the bill.
- `src/lib/world`: the three.js field. `world.ts` puts it together; `ground.ts` and `ground-bake.ts` draw the mud from the
  rules' own map of it; `crowd.ts` is everybody, in one draw; `plain-field.ts` is the flat field for a phone that cannot
  draw in 3D, and plays the same.
- `src/lib/words.ts`: every word that belongs to a rule. One line at a time.
- `src/lib/audio`: sounds and a tune for each size of band, made from arithmetic. No audio files.
- `src/features`: `field` (the drawing and every touch on it), `booking`, `building`, `live`, `night`, `bands`, `fields`,
  `settings`, `home`. `src/pages/FestivalScreen.tsx` says which is up.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: Settings has playtest tools (frame rate, £5,000, all three fields, show the
hints again). `VITE_DATA_MODE=live` is the store build, and the build fails if playtest code is left in it. See "Test APKs"
in the repo's `AGENTS.md` for the playtest APK.
