/**
 * Mother Dough's artwork. `pnpm --filter @ld/app-mother-dough brand:build` draws every logo, icon, favicon, store image
 * and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a jar under a red cloth, on gingham, at the moment he is nearly ready. The logo: the name in lower case on
 * two lines, with the jar beside it. The jar is drawn from the same outlines as the one in the app.
 */
import type { IconArt, LogoArt } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { bubblesIn, CLOTH, doughPath, GLASS, placeFace, STRIPES, topOf } from '../app/src/components/art/jar-shape'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** The lettering the app uses (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/fredoka/package.json')), 'files/fredoka-latin-700-normal.woff'))

/** The same as in the app's theme (app/src/assets/base.css). */
const COLOURS = {
  gingham: '#CFE3F2',
  check: '#8FBADB',
  jam: '#B8352A',
  crust: '#43250F',
  dough: '#F6E2BC',
  cheek: '#F0A58A',
  string: '#8A5528',
  white: '#FFFFFF',
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** Past the red line, and not yet over the top. */
const TOP = topOf(1.45)
const FACE = placeFace(TOP, false)
/** From the top of the cloth to the bottom of the glass, on the jar's own grid. */
const JAR = { top: -28, bottom: 218, width: 168 }
const JAR_HEIGHT = JAR.bottom - JAR.top

const jar = [
  `<path d="${GLASS}" fill="${COLOURS.white}" opacity=".62"/>`,
  `<path d="${doughPath(TOP)}" fill="${COLOURS.dough}"/>`,
  ...bubblesIn(TOP).map(({ x, y, r }) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${COLOURS.white}" opacity=".6"/>`),
  `<g transform="translate(0 ${FACE.y}) scale(${FACE.scale})">`,
  `<circle cx="-16" r="5.5" fill="${COLOURS.crust}"/><circle cx="16" r="5.5" fill="${COLOURS.crust}"/>`,
  `<path d="M-9 11Q0 21 9 11" fill="none" stroke="${COLOURS.crust}" stroke-width="4.5" stroke-linecap="round"/>`,
  `<circle cx="-30" cy="11" r="6" fill="${COLOURS.cheek}" opacity=".7"/><circle cx="30" cy="11" r="6" fill="${COLOURS.cheek}" opacity=".7"/>`,
  '</g>',
  `<path d="${GLASS}" fill="none" stroke="${COLOURS.white}" stroke-width="7"/>`,
  `<path d="M-56 34V120" stroke="${COLOURS.white}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`,
  `<path d="M50 117.5H72" stroke="${COLOURS.jam}" stroke-width="5"/>`,
  `<path d="${CLOTH}" fill="${COLOURS.jam}"/><path d="${STRIPES}" stroke="${COLOURS.white}" stroke-width="4" opacity=".55"/>`,
  `<path d="M-70 10Q0 0 70 10" fill="none" stroke="${COLOURS.string}" stroke-width="5"/>`,
].join('')

/** Ten squares across, every other one darker, and darker again where two cross. */
const SQUARE = ICON_UNITS / 10
const STRIPS = Array.from({ length: 5 }, (_, strip) => strip * 2 * SQUARE)
const GINGHAM = `<g fill="${COLOURS.check}" opacity=".45">${STRIPS.map(at => `<rect x="${round(at)}" width="${SQUARE}" height="${ICON_UNITS}"/>`).join('')}</g>`
  + `<g fill="${COLOURS.check}" opacity=".45">${STRIPS.map(at => `<rect y="${round(at)}" width="${ICON_UNITS}" height="${SQUARE}"/>`).join('')}</g>`

/** On a square he stands in it from the waist up. In a circle a phone might cut, he is shrunk until all of him fits. */
const icon: IconArt = ({ safeRadius, ground }) => {
  const cloth = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>${GINGHAM}` : ''
  const middle = ICON_UNITS / 2
  if (safeRadius === null)
    return `${cloth}<g transform="translate(${middle} ${ICON_UNITS * 0.2}) scale(${round(ICON_UNITS * 0.0042)})">${jar}</g>`
  const scale = safeRadius * ICON_UNITS / Math.hypot(JAR.width / 2, JAR_HEIGHT / 2)
  return `${cloth}<g transform="translate(${middle} ${round(middle - (JAR.top + JAR_HEIGHT / 2) * scale)}) scale(${round(scale)})">${jar}</g>`
}

/** Android shows only the shape, in white: the jar and its cloth, with the face cut out. */
const notificationIcon: IconArt = () => {
  const scale = ICON_UNITS * 0.9 / JAR_HEIGHT
  return [
    '<mask id="face"><rect x="-100" y="-40" width="200" height="270" fill="white"/>',
    '<g fill="none" stroke="black" stroke-width="13" stroke-linecap="round"><path d="M-26 134Q0 164 26 134"/><path d="M-28 100v.1M28 100v.1" stroke-width="24"/></g></mask>',
    `<g transform="translate(${ICON_UNITS / 2} ${round(ICON_UNITS / 2 - (JAR.top + JAR_HEIGHT / 2) * scale)}) scale(${round(scale)})">`,
    `<path d="${CLOTH}" fill="white"/><path d="M-74 26Q0 16 74 26V196Q74 216 54 216H-54Q-74 216 -74 196Z" fill="white" mask="url(#face)"/>`,
    '</g>',
  ].join('')
}

/** Shares of the size of the letters, the same as on the design board. */
const LOGO = { lines: ['mother', 'dough'], lineHeight: 0.86, spacing: -0.03, ascent: 0.74, descent: 0.2, gap: 0.3 } as const

function lineAt(line: string, x: number, y: number, size: number) {
  const outlines: string[] = []
  let across = 0
  for (const letter of line) {
    outlines.push(font.getPath(letter, x + across * size, y, size).toPathData(2))
    across += font.getAdvanceWidth(letter, 1) + LOGO.spacing
  }
  return { d: outlines.join(''), width: across - LOGO.spacing }
}
const widthOf = (line: string) => lineAt(line, 0, 0, 1).width
const WORDS_WIDTH = Math.max(...LOGO.lines.map(widthOf))
const HEIGHT = LOGO.ascent + LOGO.lineHeight + LOGO.descent
const JAR_WIDTH = JAR.width / JAR_HEIGHT * HEIGHT

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: JAR_WIDTH + LOGO.gap + WORDS_WIDTH,
  /** With the jar where there is room for colour, and the words alone, in jam, where there isn't. */
  draw(size, { shadow: hasJar }) {
    const left = hasJar ? JAR_WIDTH + LOGO.gap : 0
    const words = LOGO.lines.map((line, place) =>
      lineAt(line, (left + (WORDS_WIDTH - widthOf(line)) / 2) * size, (LOGO.ascent + place * LOGO.lineHeight) * size, size).d).join('')
    const scale = HEIGHT * size / JAR_HEIGHT
    const picture = `<g transform="translate(${round(JAR_WIDTH / 2 * size)} ${round(-JAR.top * scale)}) scale(${round(scale)})">${jar}</g>`
    return {
      body: `${hasJar ? picture : ''}<path d="${words}" fill="${hasJar ? COLOURS.crust : COLOURS.jam}"/>`,
      bounds: { x: 0, y: 0, w: Math.ceil((left + WORDS_WIDTH) * size), h: Math.ceil(HEIGHT * size) },
    }
  },
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.gingham,
  logo,
  banner: { ground: appMeta.backgroundColor, share: 0.6 },
  splash: { ground: appMeta.backgroundColor, share: 0.42 },
})
console.log(`Wrote ${written.length} brand files.`)
