/**
 * Half-Time's artwork. `pnpm --filter @ld/app-half-time brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a navy kettle on the boil with a yellow bolt on it. The logo: the name, with a red bolt where the hyphen goes.
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, svgDocument } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { BOLT } from '../app/src/components/logo-bolt'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** Lexend at the weight the app's `Logo` uses (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/lexend/package.json')), 'files/lexend-latin-800-normal.woff'))

const COLOURS = { night: '#14295A', side: '#1D3A7D', mint: '#C9F0DE', alarm: '#FF4B3E', filament: '#FFD23F', white: '#FFFFFF' }

const round = (value: number) => Math.round(value * 100) / 100

/** The kettle is drawn on a board this many units across. */
const BOARD = 200
/** The middle of the whole drawing, steam and handle included, and how far its corners are from there. */
const MIDDLE = { x: 100, y: 95 }
const REACH = 106

const STEAM = 'M26 58Q16 46 26 36T26 14M44 50Q36 40 44 32T44 16'
const HANDLE = 'M128 78Q176 74 172 120Q170 146 146 150'
const SPOUT = 'M66 100L30 84L38 68L82 86Z'
const BODY = 'M48 158Q48 92 74 78H126Q152 92 152 158Z'
const LID = 'M74 78Q76 62 100 62Q124 62 126 78Z'
const BOLT_ON_KETTLE = 'M108 88L74 128H96L88 154L126 112H102Z'

const KETTLE = [
  `<path d="${HANDLE}" fill="none" stroke="${COLOURS.night}" stroke-width="13"/>`,
  `<path d="${SPOUT}" fill="${COLOURS.night}"/>`,
  `<path d="${BODY}" fill="${COLOURS.side}"/>`,
  `<path d="M106 78H126Q152 92 152 158H122Q128 104 106 78Z" fill="${COLOURS.night}"/>`,
  `<rect x="40" y="158" width="120" height="15" rx="7" fill="${COLOURS.alarm}"/>`,
  `<path d="${LID}" fill="${COLOURS.night}"/>`,
  `<circle cx="100" cy="56" r="8" fill="${COLOURS.alarm}"/>`,
  `<path d="${BOLT_ON_KETTLE}" fill="${COLOURS.filament}"/>`,
  `<path d="${STEAM}" fill="none" stroke="${COLOURS.night}" stroke-width="6" stroke-linecap="round"/>`,
].join('')

/** As designed on a plain square. Shrunk about its middle to fit the circle a phone never cuts. */
function place(safeRadius: number | null, art: string): string {
  if (safeRadius === null)
    return `<g transform="scale(${ICON_UNITS / BOARD})">${art}</g>`
  const scale = round(safeRadius * ICON_UNITS / REACH)
  const middle = ICON_UNITS / 2
  return `<g transform="translate(${middle} ${middle}) scale(${scale}) translate(${-MIDDLE.x} ${-MIDDLE.y})">${art}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return background + place(safeRadius, KETTLE)
}

/** Android shows only the shape, in white: the kettle with the bolt cut out of it, and no steam, which is too fine. */
const notificationIcon: IconArt = () => {
  const shape = [
    `<path d="${HANDLE}" fill="none" stroke="white" stroke-width="14"/>`,
    `<path d="${SPOUT}"/><path d="${BODY}"/><path d="${LID}"/>`,
    '<rect x="36" y="158" width="128" height="18" rx="8"/><circle cx="100" cy="54" r="10"/>',
  ].join('')
  return `<mask id="bolt" maskUnits="userSpaceOnUse" x="0" y="0" width="${BOARD}" height="${BOARD}"><rect width="${BOARD}" height="${BOARD}" fill="white"/><path d="${BOLT_ON_KETTLE}" fill="black"/></mask>`
    + `<g transform="scale(${round(ICON_UNITS / 160)}) translate(-22 -30)"><g fill="white" mask="url(#bolt)">${shape}</g></g>`
}

/** Shares of the size of the letters, the same as in the app's `Logo`. */
const LOGO = { tightness: -0.045, boltWidth: 0.36, boltTop: 0.5, boltGap: 0.02, height: 1.02 }

function drawLogo(size: number, colours: { letters: string, bolt: string }): { body: string, bounds: Box } {
  const spacing = { kerning: true, letterSpacing: LOGO.tightness }
  const baseline = size * 0.82
  const half = font.getAdvanceWidth('half', size, spacing)
  const boltAt = half + size * LOGO.boltGap
  const timeAt = boltAt + size * (LOGO.boltWidth + LOGO.boltGap)
  const width = timeAt + font.getAdvanceWidth('time', size, spacing)
  const letters = [font.getPath('half', 0, baseline, size, spacing), font.getPath('time', timeAt, baseline, size, spacing)]
  const boltScale = size * LOGO.boltWidth / 40
  return {
    body: letters.map(word => `<path d="${word.toPathData(2)}" fill="${colours.letters}"/>`).join('')
      + `<path transform="translate(${round(boltAt)} ${round(baseline - size * LOGO.boltTop)}) scale(${boltScale.toFixed(4)})" d="${BOLT}" fill="${colours.bolt}"/>`,
    bounds: { x: 0, y: 0, w: Math.ceil(width), h: Math.ceil(size * LOGO.height) },
  }
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, { letters: '', bolt: '' }).bounds.w / 1000,
  draw: (size, { shadow: hasAccent }) => drawLogo(size, { letters: COLOURS.night, bolt: hasAccent ? COLOURS.alarm : COLOURS.night }),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.mint,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})

// The same logo for a dark page. `logo.svg` is navy, for the mint the game is played on.
const onNight = drawLogo(200, { letters: COLOURS.white, bolt: COLOURS.alarm })
writeFileSync(path.join(here, 'logo-on-night.svg'), svgDocument(onNight.bounds, onNight.body, appMeta.name))
console.log(`Wrote ${written.length + 1} brand files.`)
