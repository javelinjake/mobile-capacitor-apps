# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-high-tide brand:build
```

The icon is the wave and the castle from the design canvas, carried on past the edges so a phone can cut it to any shape. The logo is the name in Titan One, the same as the home screen's title.

`logo.svg` is white, for the blue of the sea. `logo-on-blue.svg` (for the panel's dark blue) and `logo-on-cream.svg` have the sand and the sea in the letters. What the other files are for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
