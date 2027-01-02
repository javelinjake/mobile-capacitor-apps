/**
 * Down Tools' artwork. `pnpm --filter @ld/app-down-tools brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: him in his hard hat, looking up out of a hole under a blue sky. His picture, `digger.png`, is a render of the
 * model in the game (`art/portrait.py`). The logo: the yellow sign from the garden fence, with hazard tape under it.
 */
import type { IconArt, LogoArt } from '../../../tooling/brand/index'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, textTile } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

// The app's display face, Barlow Condensed 800 (SIL Open Font Licence), turned into outlines.
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/barlow-condensed/package.json')), 'files/barlow-condensed-latin-800-normal.woff'))

const C = {
  navy: '#16203A',
  sky: '#55BDF2',
  ray: '#7FD0F8',
  earth: '#7A4524',
  earthLight: '#96592F',
  grass: '#7CC94A',
  grassDark: '#56A231',
  stone: '#C9A37E',
  yellow: '#FFCF1F',
  orange: '#FF8A2B',
  cream: '#FFF6E3',
  white: '#FFFFFF',
}

const r = (value: number) => Math.round(value * 100) / 100
const CENTRE = ICON_UNITS / 2

/** His picture, and how big it is: a PNG says so in its first bytes. */
const picture = readFileSync(path.join(here, 'digger.png'))
const SIZE = { w: picture.readUInt32BE(16), h: picture.readUInt32BE(20) }
const href = `data:image/png;base64,${picture.toString('base64')}`

function him(wide: number, x: number, y: number) {
  return `<image href="${href}" x="${r(x - wide / 2)}" y="${r(y)}" width="${wide}" height="${r(wide * SIZE.h / SIZE.w)}"/>`
}

/** Light bursting out from behind him. */
function rays(cx: number, cy: number) {
  const COUNT = 14
  const far = 1100
  return Array.from({ length: COUNT }, (_, n) => {
    const [from, to] = [n, n + 0.5].map(turn => turn / COUNT * Math.PI * 2)
    return `<path d="M${cx} ${cy}L${r(cx + Math.cos(from!) * far)} ${r(cy + Math.sin(from!) * far)}L${r(cx + Math.cos(to!) * far)} ${r(cy + Math.sin(to!) * far)}Z" fill="${C.ray}"/>`
  }).join('')
}

/** The lip of the hole he is standing in, in front of him: turf, then earth with stones in it. */
function lip(top: number) {
  const stones = [[110, 120, 34], [285, 160, 20], [700, 130, 24], [880, 110, 38], [560, 190, 16]]
  return `<path d="M0 ${top + 60}Q200 ${top + 14} 420 ${top + 50}T820 ${top + 40}T1024 ${top + 46}V1024H0Z" fill="${C.earth}"/>`
    + stones.map(([x, y, size]) => `<ellipse cx="${x}" cy="${top + y!}" rx="${size}" ry="${r(size! * 0.72)}" fill="${C.stone}"/><path d="M${r(x! - size!)} ${top + y!}a${size} ${r(size! * 0.72)} 0 0 0 ${size! * 2} 0z" fill="${C.earthLight}"/>`).join('')
    + `<path d="M0 ${top + 86}Q200 ${top + 42} 420 ${top + 78}T820 ${top + 68}T1024 ${top + 74}V${top + 8}Q900 ${top - 26} 800 ${top + 6}T420 ${top + 10}T0 ${top + 2}Z" fill="${C.grassDark}"/>`
    + `<path d="M0 ${top + 58}Q200 ${top + 14} 420 ${top + 50}T820 ${top + 40}T1024 ${top + 46}V${top + 8}Q900 ${top - 26} 800 ${top + 6}T420 ${top + 10}T0 ${top + 2}Z" fill="${C.grass}"/>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  // Inside a safe circle he is all there is to keep: the sky and the ground go right out to the edges.
  const wide = safeRadius === null ? 800 : Math.min(800, safeRadius * ICON_UNITS * 1.62)
  const tall = wide * SIZE.h / SIZE.w
  const top = safeRadius === null ? 118 : CENTRE - tall * 0.52
  const head = him(wide, CENTRE, top)
  // Android draws its own layer behind: he and the turf are in front of it.
  return ground
    ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>${rays(CENTRE, 470)}${head}${lip(r(top + tall * 0.9))}`
    : `${head}${lip(r(top + tall * 0.9))}`
}

/** Android shows only the shape: a hard hat with its lamp cut out. */
const notificationIcon: IconArt = ({ safeRadius }) => {
  const scale = safeRadius === null ? 1 : Math.min(1, (safeRadius * ICON_UNITS) / 560)
  return `<mask id="lamp"><rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="white"/><circle cx="512" cy="520" r="112" fill="black"/></mask>`
    + `<g transform="translate(${CENTRE} ${CENTRE}) scale(${r(scale)}) translate(${-CENTRE} ${-CENTRE})">`
    + `<path d="M120 680a392 392 0 0 1 784 0z" fill="${C.white}" mask="url(#lamp)"/><rect x="40" y="720" width="944" height="110" rx="55" fill="${C.white}"/></g>`
}

/** DOWN TOOLS on the yellow sign, over a strip of hazard tape. Without its accent (`logo-mono.svg`) there is no tape. */
const logo: LogoArt = (() => {
  const PAD = { x: 0.34, y: 0.24 }
  const EDGE = 0.07
  const TAPE = { gap: 0.1, high: 0.22 }
  const measure = (size: number) => textTile(font, 'DOWN TOOLS', size, PAD.y * size, PAD.x * size)
  return {
    label: appMeta.name,
    widthPerEm: measure(1).w,
    draw(size, { shadow }) {
      const sign = measure(size)
      const edge = EDGE * size
      const tape = { y: sign.h + TAPE.gap * size, h: TAPE.high * size }
      const step = tape.h * 1.1
      const stripes = Array.from({ length: Math.ceil(sign.w / (step * 2)) + 1 }, (_, n) => {
        const x = (n * 2 - 1) * step
        return `<path d="M${r(x)} ${r(tape.y + tape.h)}l${r(tape.h)} ${r(-tape.h)}h${r(step)}l${r(-tape.h)} ${r(tape.h)}z" fill="${C.navy}"/>`
      }).join('')
      const body = [
        `<rect width="${r(sign.w)}" height="${r(sign.h)}" rx="${r(0.16 * size)}" fill="${shadow ? C.yellow : C.cream}"/>`,
        `<rect x="${r(edge)}" y="${r(edge)}" width="${r(sign.w - edge * 2)}" height="${r(sign.h - edge * 2)}" rx="${r(0.1 * size)}" fill="none" stroke="${C.navy}" stroke-width="${r(edge * 0.6)}"/>`,
        `<path d="${sign.d}" fill="${C.navy}"/>`,
        shadow ? `<clipPath id="tape"><rect y="${r(tape.y)}" width="${r(sign.w)}" height="${r(tape.h)}" rx="${r(0.05 * size)}"/></clipPath><g clip-path="url(#tape)"><rect y="${r(tape.y)}" width="${r(sign.w)}" height="${r(tape.h)}" fill="${C.orange}"/>${stripes}</g>` : '',
      ]
      return { body: body.join(''), bounds: { x: 0, y: 0, w: Math.ceil(sign.w), h: Math.ceil(shadow ? tape.y + tape.h : sign.h) } }
    },
  }
})()

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: C.sky,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
