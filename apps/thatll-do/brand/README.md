# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-thatll-do brand:build
```

The icon is the collie from the design canvas. The logo is measured the same way as the app's `Logo` component, and shares its sheep.

`logo.svg` is dark green, for grass or a white page. `logo-on-hedge.svg` is white, for a dark one. What the other files are for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
