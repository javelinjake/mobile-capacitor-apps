/**
 * That’ll Do's artwork. `pnpm --filter @ld/app-thatll-do brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a collie looking at you, with two sheep it has not told you about. The logo: the name, with a sheep where
 * the full stop goes.
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, svgDocument } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { LOGO_SHEEP } from '../app/src/components/logo-sheep'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** Grandstander at the weight the app's `Logo` uses (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/grandstander/package.json')), 'files/grandstander-latin-800-normal.woff'))

const COLOURS = {
  ink: '#123A12',
  grass: '#5BAA4E',
  hedge: '#2F7A2B',
  field: '#6DBB5C',
  hill: '#4E9E45',
  white: '#FFFFFF',
  coat: '#22242A',
  eye: '#F2A541',
  black: '#111111',
  tongue: '#F0708A',
}

const round = (value: number) => Math.round(value * 100) / 100

/** The icon is drawn on a board this many units across. */
const BOARD = 200
const HILL = 'M0 74Q60 50 200 84V200H0Z'

const EARS = 'M66 104L38 62Q34 50 48 54L92 80ZM134 104L162 62Q166 50 152 54L108 80Z'
const HEAD = 'M100 72C142 72 154 102 148 132C142 166 122 190 100 190C78 190 58 166 52 132C46 102 58 72 100 72Z'
const BLAZE = 'M93 72Q100 70 107 72L111 114C132 124 134 156 122 174Q100 194 78 174C66 156 68 124 89 114Z'
const NOSE = 'M88 142Q100 134 112 142Q110 154 100 156Q90 154 88 142Z'
const MOUTH = 'M100 156V164M82 162Q92 172 100 164Q108 172 118 162'
const TONGUE = 'M92 169Q100 166 108 169V182Q108 192 100 192Q92 192 92 182Z'
/** The middle of the dog, ears included, and how far the tips of its ears are from there. */
const DOG = { x: 100, y: 120, reach: 100 }

const DOG_ART = [
  // Two shapes, because the ears and the head go round in different directions and would cut holes in each other.
  `<path d="${EARS}" fill="${COLOURS.coat}"/><path d="${HEAD}" fill="${COLOURS.coat}"/>`,
  `<path d="${BLAZE}" fill="${COLOURS.white}"/>`,
  ...[76, 124].map(x => `<circle cx="${x}" cy="116" r="8" fill="${COLOURS.eye}"/>`),
  ...[77, 123].map(x => `<circle cx="${x}" cy="116" r="4" fill="${COLOURS.black}"/>`),
  `<path d="${NOSE}" fill="${COLOURS.black}"/>`,
  `<path d="${MOUTH}" fill="none" stroke="${COLOURS.black}" stroke-width="4" stroke-linecap="round"/>`,
  `<path d="${TONGUE}" fill="${COLOURS.tongue}"/>`,
].join('')

/** One on each side, `closer` to the middle and lower when the corners of the square will be cut off. */
function sheep(closer: number): string {
  const one = (wool: [number, number, number][], [x, y]: [number, number]) =>
    `${wool.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COLOURS.white}"/>`).join('')}<ellipse cx="${x}" cy="${y}" rx="8" ry="10" fill="${COLOURS.coat}"/>`
  return `<g transform="translate(${closer} ${closer})">${one([[30, 40, 16], [48, 34, 17], [62, 44, 14], [44, 50, 15]], [68, 46])}</g>`
    + `<g transform="translate(${-closer} ${closer})">${one([[142, 34, 16], [160, 28, 17], [174, 40, 14], [156, 46, 15]], [138, 40])}</g>`
}

const toBoard = (art: string) => `<g transform="scale(${ICON_UNITS / BOARD})">${art}</g>`

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  const hill = `<path d="${HILL}" fill="${COLOURS.hill}"/>`
  if (safeRadius === null)
    return background + toBoard(hill + sheep(0) + DOG_ART)
  // The hill still goes right to the edges, and the animals shrink to fit the circle a phone never cuts.
  const scale = round(safeRadius * BOARD / DOG.reach)
  const middle = BOARD / 2
  return background + toBoard(`${hill}<g transform="translate(${middle} ${middle}) scale(${scale}) translate(${-DOG.x} ${-DOG.y})">${sheep(12)}${DOG_ART}</g>`)
}

/** Android shows only the shape, in white: the dog's head, with its blaze and eyes cut out of it. */
const notificationIcon: IconArt = () => {
  const holes = `<path d="${BLAZE}" fill="black"/><circle cx="74" cy="116" r="9" fill="black"/><circle cx="126" cy="116" r="9" fill="black"/>`
  return `<mask id="face" maskUnits="userSpaceOnUse" x="0" y="0" width="${BOARD}" height="${BOARD}"><rect width="${BOARD}" height="${BOARD}" fill="white"/>${holes}</mask>`
    + `<g transform="scale(${round(ICON_UNITS / 152)}) translate(-24 -45)"><g fill="white" mask="url(#face)"><path d="${EARS}"/><path d="${HEAD}"/></g><path d="${NOSE}" fill="white"/></g>`
}

/** Shares of the size of the letters, the same as in the app's `Logo`. */
const LOGO = { tightness: -0.03, line: 0.86, sheepWidth: 0.4933, sheepGap: 0.03, sheepUp: 0.02, ascent: 0.78 }

interface LogoColours { letters: string, face: string }

function drawLogo(size: number, { letters, face }: LogoColours): { body: string, bounds: Box } {
  const spacing = { kerning: true, letterSpacing: LOGO.tightness }
  const wide = font.getAdvanceWidth('That’ll', size, spacing)
  const letterDo = font.getAdvanceWidth('Do', size, spacing)
  const doFrom = (wide - letterDo - size * (LOGO.sheepGap + LOGO.sheepWidth)) / 2
  const [first, second] = [size * LOGO.ascent, size * (LOGO.ascent + LOGO.line)]
  const { board, wool, face: head } = LOGO_SHEEP
  const scale = size * LOGO.sheepWidth / board.width
  const sheepAt = { x: doFrom + letterDo + size * LOGO.sheepGap, y: second - size * LOGO.sheepUp - board.height * scale }
  const sheepArt = `${wool.map(({ x, y, r }) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${letters}"/>`).join('')}<ellipse cx="${head.x}" cy="${head.y}" rx="${head.rx}" ry="${head.ry}" fill="${face}"/>`
  return {
    body: [font.getPath('That’ll', 0, first, size, spacing), font.getPath('Do', doFrom, second, size, spacing)]
      .map(line => `<path d="${line.toPathData(2)}" fill="${letters}"/>`)
      .join('')
      + `<g transform="translate(${round(sheepAt.x)} ${round(sheepAt.y)}) scale(${scale.toFixed(4)})">${sheepArt}</g>`,
    bounds: { x: 0, y: 0, w: Math.ceil(wide), h: Math.ceil(second + size * 0.03) },
  }
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, { letters: '', face: '' }).bounds.w / 1000,
  draw: (size, { shadow: hasAccent }) => drawLogo(size, { letters: COLOURS.ink, face: hasAccent ? COLOURS.grass : COLOURS.ink }),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.field,
  logo,
  banner: { ground: appMeta.backgroundColor, share: 0.5 },
  splash: { ground: appMeta.backgroundColor },
})

// The same logo for the dark green it has on the designs. `logo.svg` is dark, for grass and for a white page.
const onHedge = drawLogo(200, { letters: COLOURS.white, face: COLOURS.coat })
writeFileSync(path.join(here, 'logo-on-hedge.svg'), svgDocument(onHedge.bounds, onHedge.body, appMeta.name))
console.log(`Wrote ${written.length + 1} brand files.`)
