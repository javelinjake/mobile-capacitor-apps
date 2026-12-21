/**
 * Pixel Pitch's artwork, from the asset pack's pixel art (`art/source/app`). `pnpm --filter @ld/app-pixel-pitch
 * brand:build` draws every logo, icon, favicon, store image and launch screen from it with `tooling/brand`. The art is
 * redrawn as squares, so it stays sharp at every size instead of being smoothed when it is resized.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, pixelLogo, pixelSceneIcon, readPixelGrid, withoutColours } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const art = (file: string) => path.resolve(here, '../art/source/app', file)

// The icon is a 32-pixel picture saved at 1024 (32 to a pixel): the crest over the pitch, under the stars. Where a mask
// cuts round it, the crest alone (the Android foreground, 12 to a pixel) stands on the night sky.
const scene = await readPixelGrid(art('icon_1024.png'), 32)
const crest = await readPixelGrid(art('icon_android_foreground_432.png'), 12)
// The PIXEL PITCH wordmark, one screen pixel to an art pixel.
const wordmark = await readPixelGrid(art('logo_pixel_pitch.png'))

/** The ball in the crest's middle, which the notification icon cuts out: Android shows only the shape. */
const BALL = '#f4f4f4'

/** The night sky behind the crest: the picture's top-left pixel. */
const sky = scene.runs[0]!.colour

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon: pixelSceneIcon({ scene, emblem: crest }),
  // The crest in white with the ball cut out, for the status bar and each alert.
  notificationIcon: pixelSceneIcon({ scene, emblem: withoutColours(crest, [BALL]) }),
  iconGround: sky,
  logo: pixelLogo({ grid: wordmark, label: appMeta.name, mono: appMeta.backgroundColor }),
  banner: { ground: appMeta.backgroundColor, share: 0.5 },
  // The app's own background, which the web view fades in from.
  splash: { ground: appMeta.backgroundColor, share: 0.45 },
})
console.log(`Wrote ${written.length} brand files.`)
