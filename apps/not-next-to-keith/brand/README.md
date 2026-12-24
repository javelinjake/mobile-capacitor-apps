# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-not-next-to-keith brand:build
```

Keith himself is `app/src/components/faces/KeithBust.tsx`, the same drawing the game uses, so a change to him there changes the icon the next time this runs.

`logo.svg` is cream and coral, for the game's green. `logo-on-light.svg` is green and red, for a pale page. What the other files are for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
