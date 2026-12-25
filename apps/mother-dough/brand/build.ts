/**
 * The app's artwork: its logo and icon. `pnpm --filter <app> brand:build` draws every logo, icon, favicon, store image
 * and launch screen from it with tooling/brand, and puts them into `app/public/` and the native projects.
 *
 * This is a placeholder: the app's first letter on a black tile, on its theme colour. Replace it with the app's own
 * (see apps/roomsnug/brand/build.ts for a finished one, and docs/brand.md), then run brand:build again.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, letterTileIcon, placeholderFont, tiledWordmark } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))

const COLOUR = { tile: '#161616', letters: '#FFFFFF' }
const font = placeholderFont()
const tileArt = { font, letter: appMeta.name.trim().charAt(0).toUpperCase(), tile: COLOUR.tile, letters: COLOUR.letters }

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon: letterTileIcon(tileArt),
  // Android shows a notification icon's shape only: the tile with the letter cut out of it.
  notificationIcon: letterTileIcon({ ...tileArt, cutOut: true }),
  iconGround: appMeta.themeColor,
  logo: tiledWordmark({ font, text: appMeta.name.toUpperCase(), label: appMeta.name, tile: COLOUR.tile, letters: COLOUR.letters, accent: appMeta.themeColor }),
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
