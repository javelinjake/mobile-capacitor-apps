/**
 * High Tide's artwork. `pnpm --filter @ld/app-high-tide brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a wave curling over a sandcastle. The logo: the name on two lines, half sand and half sea, with foam where
 * they meet.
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

/** Titan One, which the game's own headings use (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/titan-one/package.json')), 'files/titan-one-latin-400-normal.woff'))

const COLOURS = { sand: '#FFE2A0', wet: '#E5AE4E', wood: '#7A4A16', flag: '#E5383B', wall: '#DDA13E', lit: '#EDBB5E', shade: '#C98A2A', sea: '#1583A6', deep: '#0E6684', shallow: '#4CC3D9', foam: '#FFFFFF' }

const round = (value: number) => Math.round(value * 100) / 100

/** The castle and the wave are drawn on a board this many units across, and carry on past its sides. */
const BOARD = 200
/** The middle of what has to be seen, the wave's lip to the flag, and how far its corners are from there. */
const MIDDLE = { x: 97, y: 100 }
const REACH = 112

const LIP = 'C28 30 98 34 108 78C112 102 90 110 80 94'
const BEHIND = `<path d="M-300 158H500V500H-300Z" fill="${COLOURS.wet}"/>`
const CASTLE = [
  `<path d="M142 60V26" stroke="${COLOURS.wood}" stroke-width="5"/>`,
  `<path d="M144 26L172 36L144 46Z" fill="${COLOURS.flag}"/>`,
  `<path d="M96 92H106V100H114V92H124V100H132V92H142V170H96Z" fill="${COLOURS.wall}"/>`,
  `<path d="M122 58H132V68H138V58H148V68H154V58H164V170H122Z" fill="${COLOURS.lit}"/>`,
  `<path d="M148 58V68H154V58H164V170H148Z" fill="${COLOURS.shade}"/>`,
  `<path d="M160 100H168V108H176V100H184V108H190V170H160Z" fill="${COLOURS.wall}"/>`,
  `<path d="M134 170V146Q134 136 143 136Q152 136 152 146V170Z" fill="${COLOURS.wood}"/>`,
  `<rect x="138" y="86" width="9" height="16" rx="4" fill="${COLOURS.wood}"/>`,
].join('')
const WAVE = [
  `<path d="M-300 214C-130 200 -36 138 -4 84${LIP}C80 128 110 170 204 166L500 156V500H-300Z" fill="${COLOURS.sea}"/>`,
  `<path d="M-300 236C-130 226 -28 152 -4 120C14 96 40 92 58 104C64 146 120 184 204 180L500 170V500H-300Z" fill="${COLOURS.deep}"/>`,
  `<path d="M-300 214C-130 200 -36 138 -4 84${LIP}" fill="none" stroke="${COLOURS.foam}" stroke-width="9" stroke-linecap="round"/>`,
  `<circle cx="118" cy="98" r="5" fill="${COLOURS.foam}"/><circle cx="110" cy="112" r="3.5" fill="${COLOURS.foam}"/>`,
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
  return background + place(safeRadius, BEHIND + CASTLE + WAVE)
}

/** Android shows only the shape, in white: the tall tower with its flag, and the wave under it with a gap between. */
const notificationIcon: IconArt = () => {
  const curl = `M-8 176C2 140 8 100 22 82${LIP.replace('C28 30', 'C44 44')}C80 128 110 166 204 162V196H-8Z`
  return '<mask id="gap" maskUnits="userSpaceOnUse" x="-10" y="0" width="220" height="200"><rect x="-10" width="220" height="200" fill="white"/>'
    + `<path d="${curl}" fill="black" stroke="black" stroke-width="14"/></mask>`
    + `<g transform="scale(${round(ICON_UNITS / 216)}) translate(10 6)"><g fill="white"><g mask="url(#gap)">`
    + '<path d="M118 60H130V72H137V60H149V72H156V60H168V176H118Z"/><path d="M138 62V18H146L178 30L146 42V62Z"/></g>'
    + `<path d="${curl}"/></g></g>`
}

/** Shares of the size of the letters, the same as the game's title: two lines set close, the short one in the middle. */
const LOGO = { rise: 0.78, line: 0.9, drop: 0.24 }
/** Where on a line the sand stops and the sea starts, with the foam between. */
const WATERLINE = { sand: 0.5, foam: 0.55 }

function drawLogo(size: number, colours: { sand: string, foam: string, sea: string }, isPlain = false): { body: string, bounds: Box } {
  const lines = ['High', 'Tide'].map(word => ({ word, wide: font.getAdvanceWidth(word, size) }))
  const width = Math.max(...lines.map(({ wide }) => wide))
  const body = lines.map(({ word, wide }, index) => {
    const baseline = size * (LOGO.rise + index * LOGO.line)
    const letters = font.getPath(word, (width - wide) / 2, baseline, size).toPathData(2)
    if (isPlain)
      return `<path d="${letters}" fill="${colours.sea}"/>`
    const top = baseline - size * LOGO.rise
    const at = (share: number) => round(top + size * share)
    // Each laid over the last, so nothing shows through where they meet, and all tilted like a sea seen from a boat.
    const bands = [[baseline + size, colours.sea], [at(WATERLINE.foam), colours.foam], [at(WATERLINE.sand), colours.sand]] as const
    return `<clipPath id="line${index}"><path d="${letters}"/></clipPath><g clip-path="url(#line${index})"><g transform="rotate(-3 ${round(width / 2)} ${at(WATERLINE.foam)})">`
      + bands.map(([to, fill]) => `<rect x="${round(-width)}" y="${round(top - size)}" width="${round(width * 3)}" height="${round(to - top + size)}" fill="${fill}"/>`).join('')
      + '</g></g>'
  }).join('')
  return { body, bounds: { x: 0, y: 0, w: Math.ceil(width), h: Math.ceil(size * (LOGO.rise + LOGO.line + LOGO.drop)) } }
}

const ON_BLUE = { sand: COLOURS.sand, foam: COLOURS.foam, sea: COLOURS.shallow }
const ON_CREAM = { sand: COLOURS.shade, foam: COLOURS.foam, sea: COLOURS.sea }
const WHITE = { sand: COLOURS.foam, foam: COLOURS.foam, sea: COLOURS.foam }

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, WHITE).bounds.w / 1000,
  // On the blue of the launch screen and the banner it is all white, as it is on the home screen.
  draw: size => drawLogo(size, WHITE, true),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.sand,
  logo,
  banner: { ground: appMeta.backgroundColor, share: 0.44 },
  splash: { ground: appMeta.backgroundColor },
})

// Sand and sea, as designed: one for the panel's dark blue and one for a cream page.
for (const [name, colours] of [['logo-on-blue', ON_BLUE], ['logo-on-cream', ON_CREAM]] as const) {
  const { body, bounds } = drawLogo(200, colours)
  writeFileSync(path.join(here, `${name}.svg`), svgDocument(bounds, body, appMeta.name))
}
console.log(`Wrote ${written.length + 2} brand files.`)
