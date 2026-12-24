/**
 * Treble Top's artwork. `pnpm --filter @ld/app-treble-top brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a dart in the treble 20, on a board cut down to what can be seen at the size of a thumbnail. The logo: the
 * name on two lines, tilted, with the board's three colours stacked behind it. Neither has a pint in it, which matters
 * for the age rating.
 */
import type { IconArt, LogoArt } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** The lettering the app uses (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/bowlby-one/package.json')), 'files/bowlby-one-latin-400-normal.woff'))

/** The same as in the app's theme (app/src/assets/base.css). */
const COLOURS = {
  wall: '#C4152F',
  shade: '#8E0C20',
  rim: '#17171A',
  light: '#F4E4C4',
  green: '#0E9A68',
  red: '#E8304A',
  gold: '#FFD23F',
  goldShade: '#E5A800',
  steel: '#D9DEE6',
  steelLine: '#8A93A3',
  white: '#FFFFFF',
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** The icon is drawn on a square this many units across. */
const SQUARE = 200
/** The middle of the whole drawing, shadow and flights included, and how far its edge is from there. */
const MIDDLE = { x: 93, y: 101 }
const REACH = 98

/** A ring of beds, or every other one of the twenty. */
function ring(radius: number, width: number, colour: string, isEveryOther: boolean): string {
  const bed = round(2 * Math.PI * radius / 20)
  return `<circle r="${radius}" fill="none" stroke="${colour}" stroke-width="${width}"${isEveryOther ? ` stroke-dasharray="${bed} ${bed}"` : ''}/>`
}

const BOARD = [
  `<circle cx="92" cy="106" r="92" fill="${COLOURS.shade}"/>`,
  `<circle cx="92" cy="98" r="90" fill="${COLOURS.rim}"/>`,
  // Turned so that a bed is at the top, not a wire. The 20 is a dark one, with a red treble and double, as on a real board.
  '<g transform="translate(92 98) rotate(-99)">',
  `<g transform="rotate(18)">${ring(37, 74, COLOURS.light, true)}</g>`,
  ...[78, 49].flatMap(radius => [ring(radius, 9, COLOURS.green, false), ring(radius, 9, COLOURS.red, true)]),
  `<circle r="13" fill="${COLOURS.green}"/><circle r="6" fill="${COLOURS.red}"/>`,
  '</g>',
].join('')

const POINT = 'M0 0V22'
const GRIPS = 'M-7 30H7M-7 38H7M-7 46H7'
const FLIGHTS = ['M0 76L-24 100V134L0 118Z', 'M0 76L24 100V134L0 118Z'] as const
/** With its point in the treble 20. */
const IN_THE_BOARD = 'translate(92 49) rotate(-42)'

const DART = [
  `<g transform="${IN_THE_BOARD}">`,
  `<path d="${POINT}" fill="none" stroke="${COLOURS.white}" stroke-width="4" stroke-linecap="round"/>`,
  `<rect x="-7" y="20" width="14" height="42" rx="4" fill="${COLOURS.steel}"/>`,
  `<path d="${GRIPS}" fill="none" stroke="${COLOURS.steelLine}" stroke-width="3"/>`,
  `<rect x="-3" y="60" width="6" height="28" fill="${COLOURS.white}"/>`,
  `<path d="${FLIGHTS[0]}" fill="${COLOURS.gold}"/><path d="${FLIGHTS[1]}" fill="${COLOURS.goldShade}"/>`,
  '</g>',
].join('')

/** As designed on a plain square. Shrunk about its middle to fit the circle a phone never cuts. */
function place(safeRadius: number | null, art: string): string {
  if (safeRadius === null)
    return `<g transform="scale(${ICON_UNITS / SQUARE})">${art}</g>`
  const scale = round(safeRadius * ICON_UNITS / REACH)
  const middle = ICON_UNITS / 2
  return `<g transform="translate(${middle} ${middle}) scale(${scale}) translate(${-MIDDLE.x} ${-MIDDLE.y})">${art}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return background + place(safeRadius, BOARD + DART)
}

/** Android shows only the shape, in white: the dart by itself. */
const notificationIcon: IconArt = () => [
  `<g transform="translate(${ICON_UNITS * 0.14} ${ICON_UNITS * 0.14}) scale(7.4) rotate(-45)">`,
  `<path d="${POINT}" fill="none" stroke="white" stroke-width="6" stroke-linecap="round"/>`,
  '<rect x="-9" y="20" width="18" height="42" rx="5" fill="white"/><rect x="-4" y="60" width="8" height="28" fill="white"/>',
  `<path d="${FLIGHTS.join('')}" fill="white"/>`,
  '</g>',
].join('')

/** Shares of the size of the letters, the same as the app's `Logo`. */
const LOGO = { lines: ['TREBLE', 'TOP'], lineHeight: 0.98, capHeight: 0.76, degrees: -5, step: 0.06, behind: [COLOURS.green, COLOURS.gold, COLOURS.red] } as const
const SLOPE = Math.tan(LOGO.degrees * Math.PI / 180)
const widthOf = (line: string) => font.getAdvanceWidth(line, 1)
const LOGO_WIDTH = Math.max(...LOGO.lines.map(widthOf))

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: LOGO_WIDTH + LOGO.step * LOGO.behind.length,
  draw(size, { shadow }) {
    const words = LOGO.lines.map((line, place) => font.getPath(line, (LOGO_WIDTH - widthOf(line)) / 2 * size, (LOGO.capHeight + place * LOGO.lineHeight) * size, size).toPathData(2)).join('')
    const deep = shadow ? LOGO.step * LOGO.behind.length : 0
    const layers = shadow
      ? LOGO.behind.map((colour, place) => ({ colour, away: LOGO.step * (LOGO.behind.length - place) * size }))
      : []
    // The tilt lifts the right-hand end, so the top of the box is above 0.
    const lift = LOGO_WIDTH * SLOPE * size
    return {
      body: `<g transform="skewY(${LOGO.degrees})">${[...layers, { colour: shadow ? COLOURS.white : COLOURS.wall, away: 0 }]
        .map(({ colour, away }) => `<path transform="translate(${round(away)} ${round(away)})" d="${words}" fill="${colour}"/>`)
        .join('')}</g>`,
      bounds: {
        x: 0,
        y: Math.floor(lift),
        w: Math.ceil((LOGO_WIDTH + deep) * size),
        h: Math.ceil((LOGO.capHeight + LOGO.lineHeight + deep) * size - lift),
      },
    }
  },
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.wall,
  logo,
  banner: { ground: appMeta.backgroundColor, share: 0.5 },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
