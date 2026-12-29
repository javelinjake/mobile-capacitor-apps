/**
 * Mudfest's artwork, in the look of a cheap festival poster. `pnpm --filter @ld/app-mudfest brand:build` draws every logo,
 * icon, favicon, store image and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: one pink wellie, stuck fast, with the sun off the top of the stage behind it. The logo: the name in poster
 * yellow, standing in mud.
 */
import type { IconArt, LogoArt } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, textTile } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

// The app's title face, Rubik Dirt 400 (SIL Open Font Licence), turned into outlines.
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/rubik-dirt/package.json')), 'files/rubik-dirt-latin-400-normal.woff'))

/** The game's colours (app/src/assets/base.css and app/src/lib/world/palette.ts). */
const C = {
  ink: '#1B1412',
  yellow: '#F5EE1C',
  gold: '#FFC928',
  pink: '#FF3D8B',
  pinkDark: '#C81F66',
  paper: '#FFF8EC',
  mud: '#8A5230',
  mudDark: '#5C3420',
  mudLight: '#B97845',
  white: '#FFFFFF',
}

const r = (value: number) => Math.round(value * 100) / 100
const CENTRE = ICON_UNITS / 2
/** How far the wellie and its puddle reach from the centre, for fitting them inside a safe circle. */
const REACH = 400

/** Out from behind the wellie, like the top of the stage. */
function sunburst(ground: string) {
  const rays = Array.from({ length: 9 }, (_, i) => {
    const from = (i * 40 - 10) * Math.PI / 180
    const to = (i * 40 + 10) * Math.PI / 180
    const at = (angle: number) => `${r(CENTRE + Math.sin(angle) * 1500)} ${r(CENTRE + 120 - Math.cos(angle) * 1500)}`
    return `<path d="M${CENTRE} ${CENTRE + 120}L${at(from)}L${at(to)}Z" fill="${C.gold}"/>`
  })
  return `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>${rays.join('')}`
}

const BOOT = 'M372 196H604Q622 196 622 214V470Q622 540 690 566L760 594Q826 622 826 700V760H372Q354 760 354 742V214Q354 196 372 196Z'
/** What it is standing in, up over the toe, with a lip round the ankle where it has hold. */
const PUDDLE = 'M148 742Q190 676 292 690Q330 640 402 668Q470 628 540 664Q620 636 690 676Q772 640 826 694Q912 688 900 756Q940 836 800 852Q700 900 560 872Q430 910 320 866Q176 872 164 806Q120 790 148 742Z'

function wellie(line: string, width: number) {
  return [
    `<g transform="rotate(-9 512 700)">`,
    `<path d="${BOOT}" fill="${C.pink}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"/>`,
    `<path d="M560 216H602V480Q604 560 676 588L740 614Q790 636 800 690L640 640Q560 610 560 500Z" fill="${C.pinkDark}"/>`,
    `<rect x="338" y="176" width="300" height="92" rx="26" fill="${C.paper}" stroke="${line}" stroke-width="${width}"/>`,
    `<path d="M404 318V520" stroke="${C.paper}" stroke-width="30" stroke-linecap="round" opacity="0.75"/>`,
    `</g>`,
    `<path d="${PUDDLE}" fill="${C.mud}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"/>`,
    `<path d="M232 770Q300 728 372 752M650 738Q730 712 800 750" fill="none" stroke="${C.mudLight}" stroke-width="26" stroke-linecap="round"/>`,
    `<path d="M300 828Q440 862 560 832Q680 852 790 814" fill="none" stroke="${C.mudDark}" stroke-width="24" stroke-linecap="round"/>`,
    ...[[214, 588, 30], [838, 560, 36], [900, 636, 18], [172, 662, 16]].map(([x, y, size]) => `<circle cx="${x}" cy="${y}" r="${size}" fill="${C.mud}" stroke="${line}" stroke-width="${r(width * 0.7)}"/>`),
  ].join('')
}

const fitted = (safeRadius: number | null, art: string) => {
  const scale = safeRadius === null ? 1 : Math.min(1, safeRadius * ICON_UNITS / REACH)
  return `<g transform="translate(${CENTRE} ${CENTRE}) scale(${r(scale)}) translate(${-CENTRE} ${-CENTRE - 14})">${art}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => `${ground ? sunburst(ground) : ''}${fitted(safeRadius, wellie(C.ink, 26))}`

/** Android shows only the shape: the wellie, with a gap between it and the mud. */
const notificationIcon: IconArt = ({ safeRadius }) => fitted(safeRadius, [
  `<mask id="mud-gap"><rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="white"/><path d="${PUDDLE}" fill="black" stroke="black" stroke-width="56"/></mask>`,
  `<g mask="url(#mud-gap)"><path d="${BOOT}" fill="${C.white}" transform="rotate(-9 512 700)"/></g>`,
  `<path d="${PUDDLE}" fill="${C.white}"/>`,
].join(''))

/** The name, ankle deep. Without its accent (`logo-mono.svg`) it is the name alone, in one colour. */
const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: textTile(font, 'Mudfest', 1, 0, 0.12).w,
  draw(fontSize, { shadow }) {
    const { d, w, h } = textTile(font, 'Mudfest', fontSize, 0, 0.12 * fontSize)
    if (!shadow)
      return { body: `<path d="${d}" fill="${C.paper}"/>`, bounds: { x: 0, y: 0, w: Math.ceil(w), h: Math.ceil(h) } }
    const deep = 0.3 * fontSize
    const top = h - 0.13 * fontSize
    // The edge of the mud, up between the letters and down in front of them.
    const steps = 14
    const mid = top + deep * 0.45
    const edge = Array.from({ length: steps - 1 }, (_, i) => {
      const x = w * (i + 2) / (steps + 1)
      const lift = Math.sin(i * 2.4) * 0.05 * fontSize
      return `Q${r(x - w / (steps + 1) / 2)} ${r(top - 0.07 * fontSize + lift)} ${r(x)} ${r(top + lift * 0.4)}`
    }).join('')
    const body = [
      `<path d="${d}" fill="${C.yellow}"/>`,
      `<path d="M0 ${r(mid)}Q${r(w * 0.01)} ${r(top)} ${r(w / (steps + 1))} ${r(top)}${edge}Q${r(w * 0.995)} ${r(top)} ${r(w)} ${r(mid)}Q${r(w * 0.96)} ${r(top + deep * 0.9)} ${r(w * 0.8)} ${r(top + deep * 0.86)}T${r(w * 0.46)} ${r(top + deep * 0.92)}T${r(w * 0.14)} ${r(top + deep * 0.86)}Q${r(w * 0.02)} ${r(top + deep * 0.84)} 0 ${r(mid)}Z" fill="${C.mud}"/>`,
      `<path d="M${r(w * 0.08)} ${r(top + deep * 0.36)}Q${r(w * 0.2)} ${r(top + deep * 0.2)} ${r(w * 0.34)} ${r(top + deep * 0.36)}M${r(w * 0.6)} ${r(top + deep * 0.4)}Q${r(w * 0.74)} ${r(top + deep * 0.24)} ${r(w * 0.9)} ${r(top + deep * 0.36)}" fill="none" stroke="${C.mudLight}" stroke-width="${r(0.035 * fontSize)}" stroke-linecap="round"/>`,
    ]
    return { body: body.join(''), bounds: { x: 0, y: 0, w: Math.ceil(w), h: Math.ceil(top + deep) } }
  },
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: C.yellow,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})
console.log(`Wrote ${written.length} brand files.`)
