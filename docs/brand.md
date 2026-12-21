# Logos, icons and launch screens

Every app's logo, icons, favicons, store images and launch screens are drawn from code, from one file: `apps/<slug>/brand/build.ts`. It describes the app's artwork and hands it to `tooling/brand`, which makes every file each browser, phone and store needs, the same way for every app. Nobody makes an icon file by hand.

```bash
pnpm --filter @ld/app-<slug> brand:build
```

A new app starts with a placeholder: its first letter on a black tile, on its theme colour (`apps/template/brand/build.ts`). create-app draws it with the app's name and colour.

## What it makes

In `apps/<slug>/brand/` (commit them):

| File | For |
| --- | --- |
| `logo.svg`, `logo-mono.svg` | The logo with and without its accent, for anything outside the app. Letters are outlines, so no font is needed |
| `icon.svg` | The icon artwork |
| `favicon.svg`, `favicon-32.png` | The browser tab |
| `apple-touch-icon.png` | 180 × 180, an iPhone home screen bookmark |
| `icon-192.png`, `icon-512.png` | The web manifest's install icons. `icon-512.png` is also Google Play's store icon |
| `icon-maskable-512.png` | The manifest's maskable icon: the art shrunk inside the safe circle, so Android's mask never clips it |
| `ios-1024.png` | The App Store and Xcode icon: no transparency, square corners (iOS rounds them) |
| `android-foreground.png`, `android-background.png` | Android's adaptive icon layers, 432 × 432. The foreground is transparent and inside the 66dp safe circle |
| `play-feature-1024x500.png` | Google Play's feature graphic |
| `og-image.png` | 1200 × 630, the link preview |
| `splash-2732.png` | The launch screen on iPhone and on Android 11 and earlier: the logo on the app's background colour. Each phone crops it to its shape. Android 12 and later draw their own launch screen, the app icon on a colour, and take that colour from this image |
| `icon-<id>.svg`, `ios-<id>-1024.png` | Any `alternateIcons`, such as a seasonal one |
| `notification-96.png` | Android's notification icon: a white silhouette of `notificationIcon` (or the icon's art), 24dp at the largest density |

`brand:build` also:

- copies the web files into `app/public/`. `@ld/config-vite` finds them there: it links the favicons and touch icon from the page, lists the install icons in the manifest, and adds the link preview tags once `appMeta.hostname` is set. The app's `vite.config.ts` and `index.html` need nothing for them. The preview image is not cached for offline use.
- puts the notification icon into `android/` as `drawable-<density>/ic_stat_notify.png`. `@ld/config-capacitor` names it as the local notifications' `smallIcon`; without it Android shows its grey "i". A push app also needs `com.google.firebase.messaging.default_notification_icon` set to `@drawable/ic_stat_notify` in its manifest (no app has push on yet).
- puts the launcher icons (every density, square and round, adaptive on Android 8 and later), the launch screens and the Android 12 launch colour (`values/ld_splash.xml`, linked from `styles.xml`) into `app/android/`, and the App Store icon and launch screen into `app/ios/`, when those projects exist.

`cap add` makes Capacitor's stock icons and splash. `native:configure` puts the app's own back from the PNGs here, so after a fresh `cap add` running `native:configure` is enough.

## Drawing an app's own

`build.ts` passes `buildBrand` an icon and a logo. `tooling/brand` has two ready shapes, both in the boxed style:

- `letterTileIcon`: a letter on a tilted tile, on a colour.
- `tiledWordmark`: the name on a tilted tile with a hard offset shadow, measured in em, the same as `Wordmark` in `@ld/ui`. The logo in the app and in the files then match.

The letters come from a font file (`loadFont`, .ttf, .otf or .woff) and are turned into outlines. `placeholderFont()` is Archivo Black. For other artwork, an icon is any function that returns SVG markup for a 1024 square (`IconArt`). It must keep inside the safe circle when it is given a `safeRadius`. A logo is a `LogoArt`: it draws itself at a font size and says how wide it is per em.

Finished examples:

- `apps/roomsnug/brand/build.ts` (Muddle Club): its own two-tile logo and letter icon, drawn from the same measures as its `Logo` component, plus a Christmas logo.
- `apps/undisclosed-fee/brand/build.ts`: its own `IconArt` and `LogoArt`, drawn from the same measures as the app's `Logo` component (`app/src/config/sport.ts`), so the files and the screens match. The sport is one setting there: a copy of the app for another sport changes it and runs `brand:build`.
- `apps/pixel-pitch/brand/build.ts`: pixel art. `readPixelGrid` reads a PNG into its pixels and `pixelSceneIcon` / `pixelLogo` redraw them as squares, so the art stays sharp at every size instead of being smoothed when it is resized.

Pick `splash.ground` to match `appMeta.backgroundColor`. That colour shows before the splash and after it fades, so launching does not flash.

## Rules

- Change the art in `build.ts`, never in the files it writes.
- Store icons have no transparency (`ios-1024.png`, Play's 512). The build flattens them on the icon's ground colour.
- The icon's ground fills the square. iOS and Android cut their own corners: do not round them in the art.
- Run `brand:build` after changing `appMeta.name`, `themeColor` or `backgroundColor`, if `build.ts` reads them.
- The notification icon is shape only: Android paints every drawn pixel white. Give it holes that say what the app is (`withoutColours` cuts a colour out of pixel art; `letterTileIcon({ cutOut: true })` cuts the letter out of the tile).

Brick Car made its icons before this existed. It can move to `brand/build.ts` when its icons next change.
