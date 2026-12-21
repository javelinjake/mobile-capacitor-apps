/**
 * An app's logo, icons, favicons and store images, all drawn from its own artwork in code. An app's
 * `brand/build.ts` describes its icon and logo and calls `buildBrand`; `pnpm --filter <app> brand:build` runs it.
 * See docs/brand.md.
 */
export { ICON_UNITS, letterTileIcon, tiledWordmark } from './lib/art'
export type { IconArt, IconOptions, LogoArt } from './lib/art'
export { buildBrand, NOTIFICATION_SOURCE, SAFE_RADIUS, WEB_FILES } from './lib/files'
export type { BrandSpec } from './lib/files'
export { ANDROID_DENSITIES, hasNativeSources, installNativeIcons, NATIVE_SOURCES, NOTIFICATION_ICON, withSplashBackground } from './lib/native'
export { loadFont, placeholderFont, svgDocument, textTile, turnedBounds } from './lib/outline'
export type { Box } from './lib/outline'
export { pixelBounds, pixelLogo, pixelSceneIcon, pixelSvg, readPixelGrid, withoutColours } from './lib/pixel'
export type { PixelGrid } from './lib/pixel'
