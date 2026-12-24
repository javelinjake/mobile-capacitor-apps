# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-half-time brand:build
```

The icon is the kettle from the design canvas. The logo is measured the same way as the app's `Logo` component, and shares its bolt.

`logo.svg` is navy with a red bolt, for the game's mint. `logo-on-night.svg` is white, for a dark page. What the other files are for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
