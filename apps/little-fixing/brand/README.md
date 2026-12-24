# Brand files

Every logo, icon, favicon, store image and launch screen for this app, drawn by `build.ts`. Do not edit the PNGs or SVGs by hand: change `build.ts` and run

```bash
pnpm --filter @ld/app-little-fixing brand:build
```

The icon is the player, from the same pixels the game draws (`app/src/world/art/people.ts`). What each file is for, and how the files reach the web app and the stores: [docs/brand.md](../../../docs/brand.md).
