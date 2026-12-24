/**
 * Not Next to Keith's artwork. `pnpm --filter @ld/app-not-next-to-keith brand:build` draws every logo, icon, favicon,
 * store image and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: Keith in his good suit, with an empty chair on either side of him. He is drawn by the app's own `KeithBust`,
 * so the icon and the game are always the same Keith. The logo: "Not next to" over a much bigger "Keith".
 */
import type { ReactElement } from 'react'
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, svgDocument, textTile } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { KeithBust } from '../app/src/components/faces/KeithBust'
import { KEITH, ROOM } from '../app/src/components/faces/palette'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))
const { renderToStaticMarkup } = require('react-dom/server') as { renderToStaticMarkup: (element: ReactElement) => string }

/** The app's display face, Rozha One (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/rozha-one/package.json')), 'files/rozha-one-latin-400-normal.woff'))

const round = (value: number) => Math.round(value * 100) / 100

/** "Keith" on a pale page. The usual coral is too faint to read there. */
const CORAL_ON_LIGHT = '#C2412D'

/** Keith's face runs to about this far from the middle of it, ears and all. */
const FACE_RADIUS = 76
/** How much bigger than life he is on a square icon. */
const FULL_SIZE = 6.15
/** On a square icon his face sits a little above the middle. */
const FACE_RISE = 51

/** The picture of him stops at the chest. On an icon his suit carries on down, past any edge a phone might cut. */
const REST_OF_HIS_SUIT = [
  `<path d="M-66 107H66V240H-66Z" fill="${KEITH.suit}"/>`,
  `<path d="M-12 107H12V240H-12Z" fill="${ROOM.white}"/>`,
  `<path d="M-5 107H5V240H-5Z" fill="${ROOM.coral}"/>`,
].join('')

const EMPTY_CHAIRS = [-76.7, 76.7]
  .map(x => `<circle cx="${x}" cy="18.3" r="28.3" fill="none" stroke="${ROOM.tablecloth}" stroke-width="5.8" stroke-dasharray="12.5 9.2"/>`)
  .join('')

/** Shrunk to keep his face inside the circle a phone never cuts, or full size on a plain square. */
function placeKeith(safeRadius: number | null, body: string): string {
  const scale = safeRadius === null ? FULL_SIZE : Math.min(FULL_SIZE, safeRadius * ICON_UNITS / FACE_RADIUS)
  const middle = ICON_UNITS / 2
  const rise = safeRadius === null ? FACE_RISE : 0
  return `<g transform="translate(${middle} ${middle - rise}) scale(${round(scale)})">${body}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  const keith = renderToStaticMarkup(KeithBust())
  return background + placeKeith(safeRadius, EMPTY_CHAIRS + REST_OF_HIS_SUIT + keith)
}

/** Android shows only the shape, in white: his head, with the brows, eyes and moustache cut out of it. */
const notificationIcon: IconArt = ({ safeRadius }) => {
  const cutOut = [
    '<path d="M-34 -18Q-20 -24 -6 -8M34 -18Q20 -24 6 -8" fill="none" stroke="black" stroke-width="10" stroke-linecap="round"/>',
    '<circle cx="-17" cy="6" r="7" fill="black"/><circle cx="17" cy="6" r="7" fill="black"/>',
    '<path d="M-32 36Q-20 16 0 24Q20 16 32 36Q18 40 0 35Q-18 40 -32 36Z" fill="black"/>',
  ].join('')
  const head = [
    '<ellipse cx="-46" cy="2" rx="12" ry="16"/><ellipse cx="46" cy="2" rx="12" ry="16"/>',
    '<path d="M-45 -8Q-46 -52 0 -54Q46 -52 45 -8Q48 56 0 58Q-48 56 -45 -8Z"/>',
  ].join('')
  const scale = safeRadius === null ? 7.6 : round(safeRadius * ICON_UNITS / FACE_RADIUS)
  const middle = ICON_UNITS / 2
  return `<mask id="keith-face" maskUnits="userSpaceOnUse" x="-70" y="-70" width="140" height="140"><rect x="-70" y="-70" width="140" height="140" fill="white"/>${cutOut}</mask>`
    + `<g transform="translate(${middle} ${middle}) scale(${scale})"><g fill="${ROOM.white}" mask="url(#keith-face)">${head}</g></g>`
}

const TOP_LINE = 'Not next to'
const BIG_LINE = 'Keith'
/** Every measure is a share of the top line's size. */
const LOGO = { bigger: 1.62, bigTop: 0.8, height: 2.42 }

function drawLogo(size: number, colours: { top: string, big: string }): { body: string, bounds: Box } {
  const top = textTile(font, TOP_LINE, size, 0, 0)
  const big = textTile(font, BIG_LINE, size * LOGO.bigger, 0, 0)
  const indent = (top.w - big.w) / 2
  return {
    body: `<path d="${top.d}" fill="${colours.top}"/><path transform="translate(${round(indent)} ${round(size * LOGO.bigTop)})" d="${big.d}" fill="${colours.big}"/>`,
    bounds: { x: 0, y: 0, w: Math.ceil(Math.max(top.w, big.w)), h: Math.ceil(size * LOGO.height) },
  }
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, { top: '', big: '' }).bounds.w / 1000,
  draw: (size, { shadow: hasAccent }) => drawLogo(size, { top: ROOM.tablecloth, big: hasAccent ? ROOM.coral : ROOM.tablecloth }),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: ROOM.coral,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})

// The same logo for a pale page. `logo.svg` is cream, for the green the game is played on.
const onLight = drawLogo(200, { top: ROOM.marquee, big: CORAL_ON_LIGHT })
writeFileSync(path.join(here, 'logo-on-light.svg'), svgDocument(onLight.bounds, onLight.body, appMeta.name))
console.log(`Wrote ${written.length + 1} brand files.`)
