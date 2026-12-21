/**
 * Skirting Board GP's artwork, in the game's blueprint look. `pnpm --filter @ld/app-skirting-board-gp brand:build` draws
 * every logo, icon, favicon, store image and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: a toy track loop with acid rails on graph paper, a yellow car on the home straight and an orange one on the
 * back, and the chequered line. The logo: the name on a dark tile drawn with the cyan keyline, and GP on the yellow.
 */
import type { IconArt, LogoArt } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, textTile } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

// The app's display face, Barlow Condensed 700 (SIL Open Font Licence), turned into outlines.
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/barlow-condensed/package.json')), 'files/barlow-condensed-latin-700-normal.woff'))

/** The game's drawing colours (app/src/lib/race/palette.ts and base.css). */
const C = {
  sheet: '#031832',
  gridMinor: '#0A2846',
  gridMajor: '#0D3453',
  keyline: '#93DBFB',
  road: '#1B2533',
  rail: '#C7FA00',
  dash: '#DCE9F5',
  yellow: '#FFEC00',
  orange: '#FF9D21',
  paper: '#F2F8FF',
  white: '#FFFFFF',
}

const r = (value: number) => Math.round(value * 100) / 100
const CENTRE = ICON_UNITS / 2

/** The loop: a stadium round the centre, `straight` long with ends of `radius`. */
const LOOP = { straight: 330, radius: 200, road: 118, rail: 14, cy: CENTRE + 10 }
/** Half the size of everything the art draws, about the centre, for fitting it inside a safe circle. */
const ART_HALF = { w: LOOP.straight / 2 + LOOP.radius + LOOP.road / 2 + LOOP.rail, h: LOOP.radius + LOOP.road / 2 + LOOP.rail + 10 }

function stadium() {
  const { straight, radius, cy } = LOOP
  const x0 = CENTRE - straight / 2
  const x1 = CENTRE + straight / 2
  return `M${r(x0)} ${r(cy - radius)}H${r(x1)}A${radius} ${radius} 0 0 1 ${r(x1)} ${r(cy + radius)}H${r(x0)}A${radius} ${radius} 0 0 1 ${r(x0)} ${r(cy - radius)}Z`
}

/** A toy car from above, nose to the right, centred on (x, y), 1 = full size; `angle` turns it. */
function car(x: number, y: number, body: string, angle = 0) {
  const w = 150
  const h = 74
  const tyre = (tx: number, ty: number) => `<rect x="${r(tx)}" y="${r(ty)}" width="30" height="14" fill="${C.sheet}"/>`
  return `<g transform="translate(${r(x)} ${r(y)}) rotate(${angle})">${
    tyre(-w / 2 + 16, -h / 2 - 9) + tyre(w / 2 - 46, -h / 2 - 9) + tyre(-w / 2 + 16, h / 2 - 5) + tyre(w / 2 - 46, h / 2 - 5)
  }<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="16" fill="${body}" stroke="${C.sheet}" stroke-width="7"/>`
  + `<rect x="-26" y="${-h / 2 + 13}" width="52" height="${h - 26}" rx="8" fill="${C.sheet}" opacity="0.85"/>`
  + `<rect x="34" y="-10" width="22" height="20" fill="${C.paper}"/></g>`
}

/** The start line across the home straight: two rows of squares. */
function chequer(x: number) {
  const { radius, road, cy } = LOOP
  const size = road / 6
  const top = cy + radius - road / 2
  let squares = ''
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 2; column++)
      squares += `<rect x="${r(x + column * size)}" y="${r(top + row * size)}" width="${r(size)}" height="${r(size)}" fill="${(row + column) % 2 ? C.sheet : C.white}"/>`
  }
  return squares
}

function graphPaper(ground: string) {
  const lines: string[] = [`<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>`]
  for (let at = 32; at < ICON_UNITS; at += 64) {
    const major = (at - 32) % 256 === 0
    const stroke = major ? C.gridMajor : C.gridMinor
    const width = major ? 5 : 3
    lines.push(`<path d="M${at} 0V${ICON_UNITS}M0 ${at}H${ICON_UNITS}" stroke="${stroke}" stroke-width="${width}"/>`)
  }
  return lines.join('')
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const scale = safeRadius === null ? 1 : Math.min(1, (safeRadius * ICON_UNITS) / Math.hypot(ART_HALF.w, ART_HALF.h))
  const loop = stadium()
  const { radius, road, rail, cy } = LOOP
  const art = [
    `<path d="${loop}" fill="none" stroke="${C.rail}" stroke-width="${road + rail * 2}"/>`,
    `<path d="${loop}" fill="none" stroke="${C.road}" stroke-width="${road}"/>`,
    `<path d="${loop}" fill="none" stroke="${C.dash}" stroke-width="7" stroke-dasharray="30 26"/>`,
    chequer(CENTRE - 150),
    car(CENTRE + 40, cy + radius, C.yellow),
    car(CENTRE - 30, cy - radius, C.orange, 180),
  ].join('')
  return `${ground ? graphPaper(ground) : ''}<g transform="translate(${r(CENTRE)} ${r(CENTRE)}) scale(${r(scale)}) translate(${-CENTRE} ${-CENTRE})">${art}</g>`
}

/** Android shows only the shape: the loop, with the car standing clear of it. */
const notificationIcon: IconArt = ({ safeRadius }) => {
  const scale = safeRadius === null ? 1 : Math.min(1, (safeRadius * ICON_UNITS) / Math.hypot(ART_HALF.w, ART_HALF.h))
  const { radius, road, rail, cy } = LOOP
  const carX = CENTRE + 40
  const carY = cy + radius
  return `<mask id="car-gap"><rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="white"/><rect x="${carX - 100}" y="${carY - 62}" width="200" height="124" rx="28" fill="black"/></mask>`
    + `<g transform="translate(${CENTRE} ${CENTRE}) scale(${r(scale)}) translate(${-CENTRE} ${-CENTRE})">`
    + `<path d="${stadium()}" fill="none" stroke="${C.white}" stroke-width="${road + rail * 2}" mask="url(#car-gap)"/>`
    + `<rect x="${carX - 75}" y="${carY - 37}" width="150" height="74" rx="16" fill="${C.white}"/></g>`
}

/**
 * The wordmark: SKIRTING BOARD in paper on the dark tile with its cyan keyline, then GP on the yellow, and the acid rail
 * under both. Without its accent (`logo-mono.svg`) GP sits on paper and the rail is left off.
 */
const logo: LogoArt = (() => {
  const PAD_Y = 0.22
  const PAD_X = 0.3
  const KEYLINE = 0.06
  const GAP = 0.12
  const RAIL = 0.1
  const measure = (fontSize: number) => {
    const name = textTile(font, 'SKIRTING BOARD', fontSize, PAD_Y * fontSize, PAD_X * fontSize)
    const gp = textTile(font, 'GP', fontSize, PAD_Y * fontSize, PAD_X * fontSize)
    return { name, gp, width: name.w + GAP * fontSize + gp.w }
  }
  return {
    label: appMeta.name,
    widthPerEm: measure(1).width,
    draw(fontSize, { shadow }) {
      const { name, gp, width } = measure(fontSize)
      const key = KEYLINE * fontSize
      const gpX = name.w + GAP * fontSize
      const railY = name.h + GAP * fontSize
      const body = [
        `<rect x="${r(key / 2)}" y="${r(key / 2)}" width="${r(name.w - key)}" height="${r(name.h - key)}" fill="${C.sheet}" stroke="${C.keyline}" stroke-width="${r(key)}"/>`,
        `<path d="${name.d}" fill="${C.paper}"/>`,
        `<rect x="${r(gpX)}" width="${r(gp.w)}" height="${r(gp.h)}" fill="${shadow ? C.yellow : C.paper}"/>`,
        `<path transform="translate(${r(gpX)} 0)" d="${gp.d}" fill="${C.sheet}"/>`,
        shadow ? `<rect y="${r(railY)}" width="${r(width)}" height="${r(RAIL * fontSize)}" fill="${C.rail}"/>` : '',
      ]
      const height = shadow ? railY + RAIL * fontSize : name.h
      return { body: body.join(''), bounds: { x: 0, y: 0, w: Math.ceil(width), h: Math.ceil(height) } }
    },
  }
})()

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: C.sheet,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
