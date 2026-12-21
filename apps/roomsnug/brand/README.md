# Muddle Club brand files

Two stacked tiles: "muddle" in white on an ink tile tilted 4 degrees one way, "club" on a tile in the theme's accent, with an ink border, tilted 3 degrees the other. The second d of "muddle" leans into the first. The app icon is that leaning dd pair in ink on orange. Every file here is drawn by `build.ts`. Change the artwork there and run

```bash
pnpm --filter @ld/app-roomsnug brand:build
```

What each file is for, and how they reach the web app and the stores: [docs/brand.md](../../../docs/brand.md). Muddle Club adds a Christmas red icon (`icon-christmas.svg`, `ios-christmas-1024.png`, white letters) for a seasonal alternate icon, and `logo-christmas.svg`.

The letters are Archivo Black (SIL Open Font Licence), the app's display font, turned into outlines.

The app was first called Roomsnug. Its folder, packages and room server keep that slug; the bundle id is `uk.co.lewisdigital.muddleclub`.

## Using the logo

- In the app it is the `Logo` component (`app/src/components/boxlid/Logo.tsx`), not an image: live text, so the bottom tile follows the theme (orange every day, red with white letters at Christmas). The top tile never changes.
- Sizes: 50px on Home, 20px in the lobby header, 17px on other headers. Below 16px, use the app icon.
- Keep half the text size clear all round.
- A theme may pin one emblem to the top tile's top right corner, shown only on the large logo (Christmas: the Santa hat in `Emblem.tsx`). Logo and icon files never include one.
- Never set the name in capitals, straighten the leaning d, recolour the top tile, round the corners, add a shadow, stretch the letters or swap the two tilts.

## Before store submission

A UK trade mark application for "The Muddles" covers game software. Check the name before spending on store assets.
