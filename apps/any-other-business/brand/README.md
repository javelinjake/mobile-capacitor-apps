# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-any-other-business brand:build
```

The colours come from `app/src/components/palette.ts`, the same ones the game is drawn in. The sign has the same measures as the one on the title screen (`app/src/features/title/TitleScreen.tsx`); change both together.

`logo.svg` is the sign with a red stamp, and `logo-mono.svg` is the same in one ink. Both have their own paper, so they work on any colour. What the other files are for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
