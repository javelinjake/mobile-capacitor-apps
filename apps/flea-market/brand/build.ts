/**
 * Flea Market's artwork. `pnpm --filter @ld/app-flea-market brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a teapot on the stall with its price crossed out. The logo: the name on a luggage tag, tied on at a slant.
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
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/sansita-swashed/package.json')), 'files/sansita-swashed-latin-800-normal.woff'))

/** The same as in the app's theme (app/src/assets/base.css). */
const COLOURS = {
  cloth: '#F4AE9C',
  table: '#B5452F',
  stitch: '#F9D9C4',
  teal: '#17807B',
  tealLight: '#2BA39C',
  tealDark: '#0F5C59',
  gold: '#F6C445',
  goldDark: '#D99A22',
  cream: '#FFF1DC',
  creamDark: '#F0D9B8',
  ink: '#3A1B12',
  red: '#D6332A',
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** The icon is drawn on a square this many units across. */
const SQUARE = 200
/** The middle of the teapot and its tag, and how far the furthest corner is from there. */
const MIDDLE = { x: 96, y: 108 }
const REACH = 92
/** Where the table starts. */
const TABLE_TOP = 158

const gradient = (id: string, from: string, to: string, way = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${id}" ${way}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`

const PAINTS = [
  '<defs>',
  gradient('pot', COLOURS.tealLight, COLOURS.tealDark, 'x1="0.15" y1="0" x2="0.9" y2="1"'),
  gradient('lid', COLOURS.teal, COLOURS.tealDark),
  gradient('knob', COLOURS.gold, COLOURS.goldDark),
  gradient('card', COLOURS.cream, COLOURS.creamDark),
  '</defs>',
].join('')

const DAISY = '<g transform="translate(88 121)">'
  + `<g fill="${COLOURS.cream}">${[0, 72, 144, 216, 288].map(turn => `<ellipse cx="0" cy="-13" rx="8.5" ry="10.5" transform="rotate(${turn})"/>`).join('')}</g>`
  + `<circle r="8" fill="url(#knob)"/></g>`

const TEAPOT = [
  `<ellipse cx="102" cy="169" rx="66" ry="8" fill="${COLOURS.ink}" fill-opacity="0.32"/>`,
  `<path d="M142 92Q184 82 178 118Q172 146 134 144" fill="none" stroke="${COLOURS.tealDark}" stroke-width="13"/>`,
  `<path d="M58 114Q34 108 28 80L14 78L18 65L45 70Q50 90 66 92Z" fill="url(#lid)"/>`,
  '<path d="M50 116Q50 76 100 76Q150 76 150 116Q150 162 122 168H78Q50 162 50 116Z" fill="url(#pot)"/>',
  '<path d="M66 79Q70 60 100 60Q130 60 134 79Q100 90 66 79Z" fill="url(#lid)"/>',
  '<circle cx="100" cy="53" r="10" fill="url(#knob)"/>',
  `<path d="M60 108Q62 92 78 87" fill="none" stroke="${COLOURS.cream}" stroke-opacity="0.65" stroke-width="6" stroke-linecap="round"/>`,
  DAISY,
].join('')

const PRICE = [
  '<g transform="rotate(18 152 128)">',
  `<path d="M134 117L154 103L174 117V165H134Z" fill="${COLOURS.ink}" fill-opacity="0.3"/>`,
  '<path d="M132 112L152 98L172 112V160H132Z" fill="url(#card)"/>',
  `<circle cx="152" cy="112" r="5" fill="${COLOURS.table}"/>`,
  `<path d="M142 128H162M142 140H162" stroke="${COLOURS.ink}" stroke-width="5" stroke-linecap="round"/>`,
  `<path d="M139 150L165 120" stroke="${COLOURS.red}" stroke-width="7" stroke-linecap="round"/>`,
  '</g>',
  // The string, through the hole and round the handle.
  `<path d="M157 113C143 100 148 80 160 80C174 81 171 101 157 113" fill="none" stroke="${COLOURS.ink}" stroke-width="3.5" stroke-linecap="round"/>`,
].join('')

/** The table goes right across, whatever size the teapot is on it. */
function table(top: number, scale: number): string {
  return [
    `<rect y="${top}" width="${ICON_UNITS}" height="${ICON_UNITS - top}" fill="${COLOURS.table}"/>`,
    `<path d="M0 ${top}H${ICON_UNITS}" stroke="${COLOURS.stitch}" stroke-width="${round(6 * scale)}" stroke-dasharray="${round(14 * scale)} ${round(10 * scale)}"/>`,
  ].join('')
}

const icon: IconArt = ({ safeRadius, ground }) => {
  // As designed on a plain square. Shrunk about its middle to fit the circle a phone never cuts.
  const scale = safeRadius === null ? ICON_UNITS / SQUARE : round(safeRadius * ICON_UNITS / REACH)
  const [x, y] = safeRadius === null ? [0, 0] : [round(ICON_UNITS / 2 - MIDDLE.x * scale), round(ICON_UNITS / 2 - MIDDLE.y * scale)]
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return `${PAINTS}${background}${table(round(y + TABLE_TOP * scale), scale)}<g transform="translate(${x} ${y}) scale(${scale})">${TEAPOT}${PRICE}</g>`
}

/** Android shows only the shape, in white: the teapot by itself. */
const notificationIcon: IconArt = () => [
  `<g transform="translate(${ICON_UNITS * 0.01} ${ICON_UNITS * -0.03}) scale(5.1)" fill="white">`,
  '<path d="M142 92Q184 82 178 118Q172 146 134 144" fill="none" stroke="white" stroke-width="14"/>',
  '<path d="M58 114Q34 108 28 80L14 78L18 65L45 70Q50 90 66 92Z"/>',
  '<path d="M50 116Q50 84 66 84Q100 95 134 84Q150 84 150 116Q150 162 122 168H78Q50 162 50 116Z"/>',
  '<path d="M66 77Q70 60 100 60Q130 60 134 77Q100 88 66 77Z"/><circle cx="100" cy="51" r="10"/>',
  '</g>',
].join('')

/** Shares of the size of the letters, as on the design. */
const TAG = { lines: ['Flea', 'Market'], lineHeight: 0.86, firstBaseline: 0.93, left: 0.82, right: 0.42, height: 2.28, hole: { x: 0.44, radius: 0.13 }, corner: 0.16, degrees: -4, shadow: 0.09 } as const
const TAG_WIDTH = TAG.left + Math.max(...TAG.lines.map(line => font.getAdvanceWidth(line, 1))) + TAG.right
const TILT = { across: Math.cos(TAG.degrees * Math.PI / 180), down: Math.sin(-TAG.degrees * Math.PI / 180) }

/** Round at the end with the hole, and square at the other. */
function tagShape(size: number): string {
  const [w, h, end, corner] = [TAG_WIDTH * size, TAG.height * size, TAG.height * size * 0.42, TAG.corner * size].map(round) as [number, number, number, number]
  return `M${end} 0H${round(w - corner)}Q${w} 0 ${w} ${corner}V${round(h - corner)}Q${w} ${h} ${round(w - corner)} ${h}H${end}Q0 ${h} 0 ${round(h / 2)}Q0 0 ${end} 0Z`
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: TAG_WIDTH + TAG.shadow,
  draw(size, { shadow }) {
    const words = TAG.lines.map((line, place) => font.getPath(line, TAG.left * size, (TAG.firstBaseline + place * TAG.lineHeight) * size, size).toPathData(2)).join('')
    const hole = `<circle cx="${round(TAG.hole.x * size)}" cy="${round(TAG.height / 2 * size)}" r="${round(TAG.hole.radius * size)}"`
    const tag = tagShape(size)
    const away = round(TAG.shadow * size)
    // In one colour, the name and the hole are cut out of the tag.
    const body = shadow
      ? [
          `<path transform="translate(${away} ${away})" d="${tag}" fill="${COLOURS.ink}" fill-opacity="0.35"/>`,
          `<path d="${tag}" fill="${COLOURS.cream}"/>`,
          `<path d="${words}" fill="${COLOURS.table}"/>`,
          `${hole} fill="${COLOURS.table}"/>`,
          `${hole} fill="none" stroke="${COLOURS.gold}" stroke-width="${round(0.05 * size)}"/>`,
        ]
      : [`<mask id="tag-cut"><path d="${tag}" fill="white"/><path d="${words}" fill="black"/>${hole} fill="black"/></mask>`, `<path d="${tag}" fill="${COLOURS.table}" mask="url(#tag-cut)"/>`]
    // Tilting it lifts the right-hand end above 0, and pushes the bottom out to the right.
    const [w, h] = [(TAG_WIDTH + TAG.shadow) * size, (TAG.height + TAG.shadow) * size]
    return {
      body: `<g transform="rotate(${TAG.degrees})">${body.join('')}</g>`,
      bounds: { x: 0, y: Math.floor(-w * TILT.down), w: Math.ceil(w * TILT.across + h * TILT.down), h: Math.ceil(h * TILT.across + w * TILT.down) },
    }
  },
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.cloth,
  logo,
  banner: { ground: COLOURS.teal, share: 0.5 },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
