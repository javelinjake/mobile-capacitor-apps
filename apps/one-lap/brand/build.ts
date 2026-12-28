/**
 * One Lap's artwork. `pnpm --filter @ld/app-one-lap brand:build` draws every logo, icon, favicon, store image and launch
 * screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a figure 1 that is a track, with the car on it, crossing the line. The logo: the name, leaning into the wind,
 * with an O that is a very small track.
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, svgDocument } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** Saira Extra Condensed at the weight the app's `Logo` uses (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/saira-extra-condensed/package.json')), 'files/saira-extra-condensed-latin-800-normal.woff'))

const COLOURS = { sand: '#FF6A13', tarmac: '#14323C', line: '#7FA3AD', you: '#FFD84A', sandText: '#E04F00', white: '#FFFFFF', tyre: '#000000' }

const round = (value: number) => Math.round(value * 100) / 100

/** The icon is drawn on a board this many units across. */
const BOARD = 200
/** The middle of the 1, and how far its corners are from there. */
const MIDDLE = { x: 100, y: 100 }
const REACH = 103

const ONE = 'M54 72L98 34Q122 18 122 48V136Q122 146 132 146H142Q156 146 156 160Q156 174 142 174H58Q44 174 44 160Q44 146 58 146H70Q80 146 80 136V88L70 94Q56 100 50 90Q46 80 54 72Z'

const TRACK = [
  `<g fill="none" stroke-linejoin="round">`,
  `<path d="${ONE}" stroke="${COLOURS.white}" stroke-width="27"/>`,
  `<path d="${ONE}" stroke="${COLOURS.tarmac}" stroke-width="20"/>`,
  `<path d="${ONE}" stroke="${COLOURS.line}" stroke-width="2" stroke-dasharray="7 7"/>`,
  '</g>',
  `<path d="M112 108H132M112 114H132" stroke="${COLOURS.white}" stroke-width="4" stroke-dasharray="4 4"/>`,
].join('')

const CAR = [
  '<g transform="translate(122 78)">',
  ...[[-11, -13, 5, 9], [6, -13, 5, 9], [-12, 7, 6, 11], [6, 7, 6, 11]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${COLOURS.tyre}"/>`),
  `<path d="M-3 -22H3L6 2V18H-6V2Z" fill="${COLOURS.you}"/>`,
  `<path d="M-10 -22H10V-18H-10ZM-9 16H9V21H-9Z" fill="${COLOURS.white}"/>`,
  `<circle r="3" cy="2" fill="${COLOURS.tarmac}"/>`,
  '</g>',
].join('')

/** As designed on a plain square. Shrunk about its middle to fit the circle a phone never cuts. */
function place(safeRadius: number | null, art: string): string {
  if (safeRadius === null)
    return `<g transform="scale(${ICON_UNITS / BOARD})">${art}</g>`
  const middle = ICON_UNITS / 2
  return `<g transform="translate(${middle} ${middle}) scale(${round(safeRadius * ICON_UNITS / REACH)}) translate(${-MIDDLE.x} ${-MIDDLE.y})">${art}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return background + place(safeRadius, TRACK + CAR)
}

/** Android shows only the shape, in white: the track, with the car's place on it left clear. */
const notificationIcon: IconArt = () =>
  `<mask id="car" maskUnits="userSpaceOnUse" x="0" y="0" width="${BOARD}" height="${BOARD}"><rect width="${BOARD}" height="${BOARD}" fill="white"/><rect x="104" y="66" width="36" height="36" fill="black"/></mask>`
  + `<g transform="scale(${round(ICON_UNITS / 176)}) translate(-12 -8)"><g mask="url(#car)"><path d="${ONE}" fill="none" stroke="white" stroke-width="20" stroke-linejoin="round"/></g><circle cx="122" cy="84" r="12" fill="white"/></g>`

/** Shares of the size of the letters, the same as in the app's `Logo`. The O is drawn on a board 60 by 96. */
const LOGO = { tightness: -0.01, oWidth: 0.41, oHeight: 0.66, gap: 0.12, lean: 10, height: 0.74 }

function drawLogo(size: number, colours: { one: string, lap: string, dashes: string | null }): { body: string, bounds: Box } {
  const spacing = { kerning: true, letterSpacing: LOGO.tightness }
  const baseline = size * LOGO.height
  const neAt = size * (LOGO.oWidth + LOGO.tightness)
  const lapAt = neAt + font.getAdvanceWidth('NE', size, spacing) + size * LOGO.gap
  const width = lapAt + font.getAdvanceWidth('LAP', size, spacing)
  // Leaning to the right from the foot of the letters.
  const lean = Math.tan(LOGO.lean * Math.PI / 180)
  const ring = '<rect x="9" y="9" width="42" height="78" rx="21" fill="none"'
  const o = `<g transform="translate(0 ${round(baseline - size * LOGO.oHeight)}) scale(${round(size * LOGO.oWidth / 60 * 100) / 100} ${round(size * LOGO.oHeight / 96 * 100) / 100})">${ring} stroke="${colours.one}" stroke-width="18"/>${colours.dashes ? `${ring} stroke="${colours.dashes}" stroke-width="2.5" stroke-dasharray="7 7"/>` : ''}</g>`
  const letters = [
    `<path d="${font.getPath('NE', neAt, baseline, size, spacing).toPathData(2)}" fill="${colours.one}"/>`,
    `<path d="${font.getPath('LAP', lapAt, baseline, size, spacing).toPathData(2)}" fill="${colours.lap}"/>`,
  ]
  return {
    body: `<g transform="matrix(1 0 ${round(-lean * 1000) / 1000} 1 ${round(lean * baseline)} 0)">${o}${letters.join('')}</g>`,
    bounds: { x: 0, y: 0, w: Math.ceil(width + lean * baseline), h: Math.ceil(size * (LOGO.height + 0.02)) },
  }
}

/** On the sand, the ground of the launch screen and the store's banner. */
const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, { one: '', lap: '', dashes: null }).bounds.w / 1000,
  draw: (size, { shadow: hasAccent }) => drawLogo(size, { one: COLOURS.tarmac, lap: hasAccent ? COLOURS.white : COLOURS.tarmac, dashes: hasAccent ? COLOURS.sand : null }),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.sand,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})

// The two the designs show: on the navy, and on white.
const OTHERS = {
  'logo-on-navy.svg': { one: COLOURS.white, lap: COLOURS.you, dashes: COLOURS.tarmac },
  'logo-on-white.svg': { one: COLOURS.sandText, lap: COLOURS.tarmac, dashes: COLOURS.white },
}
for (const [file, colours] of Object.entries(OTHERS)) {
  const { bounds, body } = drawLogo(200, colours)
  writeFileSync(path.join(here, file), svgDocument(bounds, body, appMeta.name))
}
console.log(`Wrote ${written.length + 2} brand files.`)
