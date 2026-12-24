/**
 * Any Other Business's artwork. `pnpm --filter @ld/app-any-other-business brand:build` draws every logo, icon, favicon,
 * store image and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a duck in the chain of office, looking at you. The logo: item seven on the agenda, typed on a sign, with
 * the clerk's stamp on the corner. The sign has the same measures as the one on the title screen.
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, textTile, turnedBounds } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { COUNCIL, PAINT, PROPS } from '../app/src/components/palette'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** The app's typewriter face, Special Elite (Apache Licence 2.0), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/special-elite/package.json')), 'files/special-elite-latin-400-normal.woff'))

const round = (value: number) => Math.round(value * 100) / 100

/** The duck is drawn in a square this many units across. */
const DUCK_UNITS = 200
/** The middle of its head and medal, and how far they reach. A phone's mask must not cut inside this. */
const FACE = { x: 88, y: 103, radius: 84 }

const HEAD_AND_BODY = [
  'M58 84C56 126 30 150 40 204V420H176V204C184 150 156 112 124 92Z',
  'M92 24A38 38 0 1 0 92 100A38 38 0 1 0 92 24Z',
]
const CHAIN = 'M56 104Q60 146 96 150Q132 146 138 106'
const STAR = 'M96 149L99 158L108 158L101 164L104 173L96 167L88 173L91 164L84 158L93 158Z'

/** The body carries on well past the bottom, for a phone that slides the picture about. */
const DUCK = [
  `<path d="${HEAD_AND_BODY[0]}" fill="${COUNCIL.white}"/>`,
  `<path d="M124 92C156 112 184 150 176 204V420H136V204C150 160 144 120 112 100Z" fill="${PAINT.duckWing}"/>`,
  `<path d="${HEAD_AND_BODY[1]}" fill="${COUNCIL.white}"/>`,
  `<path d="M58 60Q26 54 20 70Q28 84 62 80Q56 70 58 60Z" fill="${PAINT.bill}"/>`,
  `<path d="M20 70Q40 74 60 72L62 80Q28 84 20 70Z" fill="${PAINT.billShade}"/>`,
  `<circle cx="82" cy="56" r="6" fill="${COUNCIL.ink}"/>`,
  `<path d="M70 42L92 48" stroke="${COUNCIL.ink}" stroke-width="6" stroke-linecap="round"/>`,
  `<path d="${CHAIN}" fill="none" stroke="${PROPS.gold}" stroke-width="11"/>`,
  `<path d="${CHAIN}" fill="none" stroke="${COUNCIL.mustard}" stroke-width="11" stroke-dasharray="9 5"/>`,
  `<circle cx="96" cy="164" r="19" fill="${PROPS.gold}"/>`,
  `<circle cx="96" cy="161" r="19" fill="${COUNCIL.mustard}"/>`,
  `<path d="${STAR}" fill="${PROPS.gold}"/>`,
].join('')

/** At full size, or shrunk until the head and the medal are inside the circle a phone never cuts. */
function placeDuck(safeRadius: number | null, body: string): string {
  const full = ICON_UNITS / DUCK_UNITS
  if (safeRadius === null)
    return `<g transform="scale(${round(full)})">${body}</g>`
  const scale = round(Math.min(full, safeRadius * ICON_UNITS / FACE.radius))
  const middle = ICON_UNITS / 2
  return `<g transform="translate(${round(middle - FACE.x * scale)} ${round(middle - FACE.y * scale)}) scale(${scale})">${body}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return background + placeDuck(safeRadius, DUCK)
}

/** Android shows only the shape, in white: a cross duck, with its brow, eye and chain cut out of it. */
const notificationIcon: IconArt = ({ safeRadius }) => {
  const whole = '<rect width="200" height="200" fill="white"/>'
  const cutOut = [
    '<circle cx="82" cy="58" r="8" fill="black"/>',
    '<path d="M66 40L94 48" stroke="black" stroke-width="9" stroke-linecap="round"/>',
    `<path d="${CHAIN}" fill="none" stroke="black" stroke-width="9"/>`,
    '<circle cx="96" cy="161" r="17" fill="black"/>',
  ].join('')
  const shape = [
    `<path d="M58 84C56 126 38 150 44 186H172C176 150 156 112 124 92Z"/>`,
    `<path d="${HEAD_AND_BODY[1]}"/>`,
    '<path d="M58 60Q26 54 20 70Q28 84 62 80Q56 70 58 60Z"/>',
  ].join('')
  return `<mask id="duck-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">${whole}${cutOut}</mask>${placeDuck(safeRadius, `<g fill="${COUNCIL.white}" mask="url(#duck-cut)">${shape}</g>`)}`
}

const LINES = ['7. Any other', 'business'] as const
const STAMPED = 'carried'
/** Every measure is a share of the letters' size, as on the title screen. */
const SIGN = { top: 0.42, side: 0.5, bottom: 0.3, border: 0.05, line: 1.08, indent: 1.2, tilt: -2 }
const STAMP = { size: 0.5, top: 0.18, side: 0.2, bottom: 0.08, border: 0.07, right: 0.45, below: 0.42, tilt: -9 }

interface SignColours { paper: string, letters: string, stamp: string }

/** A bordered box with its border drawn inside its edges, as a browser does. */
function borderedBox(w: number, h: number, border: number, fill: string, stroke: string): string {
  return `<rect x="${round(border / 2)}" y="${round(border / 2)}" width="${round(w - border)}" height="${round(h - border)}" fill="${fill}" stroke="${stroke}" stroke-width="${round(border)}"/>`
}

function drawStamp(size: number, right: number, bottom: number, { paper, stamp }: SignColours): { body: string, box: Box } {
  const word = textTile(font, STAMPED, size * STAMP.size, 0, 0)
  const border = size * STAMP.border
  const w = word.w + 2 * (border + size * STAMP.side)
  const h = word.h + 2 * border + size * (STAMP.top + STAMP.bottom)
  const box = { x: right + size * STAMP.right - w, y: bottom + size * STAMP.below - h, w, h }
  const body = [
    `<g transform="translate(${round(box.x)} ${round(box.y)}) rotate(${STAMP.tilt} ${round(w / 2)} ${round(h / 2)})">`,
    borderedBox(w, h, border, paper, stamp),
    `<path transform="translate(${round(border + size * STAMP.side)} ${round(border + size * STAMP.top)})" d="${word.d}" fill="${stamp}"/>`,
    '</g>',
  ].join('')
  return { body, box }
}

function drawSign(size: number, colours: SignColours): { body: string, bounds: Box } {
  const [top, bottom] = LINES.map(line => textTile(font, line, size, 0, 0))
  const border = size * SIGN.border
  const left = border + size * SIGN.side
  // `line-height` puts half of its extra above the letters.
  const firstLine = border + size * (SIGN.top + (SIGN.line - 1) / 2)
  const w = top!.w + 2 * left
  const h = 2 * border + size * (SIGN.top + 2 * SIGN.line + SIGN.bottom)
  const stamp = drawStamp(size, w, h, colours)
  const body = [
    `<g transform="rotate(${SIGN.tilt} ${round(w / 2)} ${round(h / 2)})">`,
    borderedBox(w, h, border, colours.paper, colours.letters),
    `<path transform="translate(${round(left)} ${round(firstLine)})" d="${top!.d}" fill="${colours.letters}"/>`,
    `<path transform="translate(${round(left + size * SIGN.indent)} ${round(firstLine + size * SIGN.line)})" d="${bottom!.d}" fill="${colours.letters}"/>`,
    stamp.body,
    '</g>',
  ].join('')
  // The stamp leans further than the sign, so it is given a little room of its own.
  const room = size * 0.12
  const stampRoom = { x: stamp.box.x - room, y: stamp.box.y - room, w: stamp.box.w + 2 * room, h: stamp.box.h + 2 * room }
  return { body, bounds: turnedBounds([{ x: 0, y: 0, w, h }, stampRoom], w / 2, h / 2, SIGN.tilt) }
}

const COLOURS: SignColours = { paper: COUNCIL.paper, letters: COUNCIL.ink, stamp: COUNCIL.stamp }
/** One ink: the stamp is the same as the letters. */
const ONE_INK: SignColours = { ...COLOURS, stamp: COUNCIL.ink }

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawSign(1000, COLOURS).bounds.w / 1000,
  draw: (size, { shadow: hasAccent }) => drawSign(size, hasAccent ? COLOURS : ONE_INK),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COUNCIL.chamber,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})

console.log(`Wrote ${written.length} brand files.`)
