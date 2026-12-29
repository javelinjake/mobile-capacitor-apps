# Brick Car art

Source art, sheets and audio for the game. Optimised copies go into `../app/src/assets/game/`.

## Places

The five places (kitchen, garden, living room, garage, street) are made from real all-round photos, with scanned
objects standing in them. All of it comes from [Poly Haven](https://polyhaven.com) under
[CC0 1.0](https://polyhaven.com/license): public domain, so it may be used in a paid app with no credit.

`places/assets.json` lists every file used by its Poly Haven name. `places/build.mjs` downloads them and makes the
game's copies:

- `places/`: the photos, 4096 x 2048 webp.
- `surfaces/`: close-up floor and wood pictures, each with its bumps.
- `models/`: the objects, cut down to the number of triangles in the list, with small webp pictures.

Run it again only to add or change something: `pnpm --filter @ld/app-brick-car art:places`. It needs the internet. To
add an object, put it in `assets.json`, run the script, and give its size in `../core/src/places/models.ts`.

## Challenge pictures

`cards/build.mjs` plays each challenge in a browser and takes its picture for the Play screen. With the app running
(`pnpm --filter @ld/app-brick-car dev`), run `pnpm --filter @ld/app-brick-car art:cards`, or add challenge ids to do only
those. Run it again when a place, a challenge or a starter car changes.
