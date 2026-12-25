/**
 * Two Point Two's artwork. `pnpm --filter @ld/app-two-point-two brand:build` draws every logo, icon, favicon, store image
 * and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: one wheel, straight on, with its nut done up. The logo: the name as a time on a clock, “Two.” over “Two”.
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

/** Chakra Petch, which the game's own clock and headings use (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/chakra-petch/package.json')), 'files/chakra-petch-latin-700-normal.woff'))

const COLOURS = { pink: '#FF2E63', tar: '#101114', white: '#FFFFFF', tyre: '#17181C', rim: '#2A2C33', spoke: '#B9BEC8', hub: '#3A3D46' }

const round = (value: number) => Math.round(value * 100) / 100

/** The wheel as designed, 41 of the 100 units across the square, round its own middle. */
const WHEEL = 41
const SPOKES = 10

function hexagon(radius: number): string {
  const corners = Array.from({ length: 6 }, (_, index) => index * Math.PI / 3)
  return `M${corners.map(angle => `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`).join('L')}Z`
}

const at = (share: number) => round(WHEEL * share)
const SPOKE = `M${at(-0.05)} ${at(-0.2)}L${at(-0.085)} ${at(-0.62)}H${at(0.085)}L${at(0.05)} ${at(-0.2)}Z`
const spokes = (colour: string) => Array.from({ length: SPOKES }, (_, index) => `<path transform="rotate(${index * 360 / SPOKES})" d="${SPOKE}" fill="${colour}"/>`).join('')

const wheel = [
  `<circle r="${WHEEL}" fill="${COLOURS.tyre}"/>`,
  `<circle r="${at(0.9)}" fill="none" stroke="${COLOURS.white}" stroke-width="${at(0.05)}" stroke-dasharray="${at(1.1)} ${at(0.312)}"/>`,
  `<circle r="${at(0.68)}" fill="${COLOURS.rim}"/>`,
  spokes(COLOURS.spoke),
  `<circle r="${at(0.24)}" fill="${COLOURS.hub}"/>`,
  `<path d="${hexagon(at(0.16))}" fill="${COLOURS.white}"/>`,
].join('')

/** The wheel's edge comes this far out on a plain square, and to the edge of the circle a phone never cuts. */
function place(safeRadius: number | null, art: string): string {
  const scale = safeRadius === null ? ICON_UNITS / 100 : safeRadius * ICON_UNITS / WHEEL
  return `<g transform="translate(${ICON_UNITS / 2} ${ICON_UNITS / 2}) scale(${round(scale)})">${art}</g>`
}

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  return background + place(safeRadius, wheel)
}

/** Shares of the size of the letters: two lines set close, the way they are designed. */
const LOGO = { rise: 0.74, line: 0.84, drop: 0.06 }

function drawLogo(size: number, letters: string, point: string): { body: string, bounds: Box } {
  const wide = font.getAdvanceWidth('Two', size)
  const [first, second] = [size * LOGO.rise, size * (LOGO.rise + LOGO.line)]
  const line = (word: string, x: number, y: number, fill: string) => `<path d="${font.getPath(word, x, y, size).toPathData(2)}" fill="${fill}"/>`
  return {
    body: line('Two', 0, first, letters) + line('.', wide, first, point) + line('Two', 0, second, letters),
    bounds: { x: 0, y: 0, w: Math.ceil(wide + font.getAdvanceWidth('.', size)), h: Math.ceil(size * (LOGO.rise + LOGO.line + LOGO.drop)) },
  }
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, COLOURS.tar, COLOURS.white).bounds.w / 1000,
  // On the pink of the launch screen and the banner, a pink full stop could not be seen.
  draw: size => drawLogo(size, COLOURS.tar, COLOURS.white),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  iconGround: COLOURS.pink,
  logo,
  banner: { ground: appMeta.backgroundColor, share: 0.34 },
  splash: { ground: appMeta.backgroundColor },
})

// As designed, with the pink full stop: one for a pale page and one for a dark one.
for (const [name, letters] of [['logo-on-pale', COLOURS.tar], ['logo-on-dark', COLOURS.white]] as const) {
  const { body, bounds } = drawLogo(200, letters, COLOURS.pink)
  writeFileSync(path.join(here, `${name}.svg`), svgDocument(bounds, body, appMeta.name))
}
console.log(`Wrote ${written.length + 2} brand files.`)
