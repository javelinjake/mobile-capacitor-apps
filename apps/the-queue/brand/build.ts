/**
 * The Queue's artwork. `pnpm --filter @ld/app-the-queue brand:build` draws every logo, icon, favicon, store image and
 * launch screen from it with `tooling/brand` (docs/brand.md). The people are the same shapes the game draws.
 *
 * The icon: four people in a queue, going off the edge. The logo: the name, which goes on a bit.
 */
import type { Box, IconArt, LogoArt } from '../../../tooling/brand/index'
import type { Colour, Look, Shape } from '../app/src/components/person-shapes'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrand, ICON_UNITS, loadFont, svgDocument } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { BODY, carriedBy } from '../app/src/components/person-shapes'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.resolve(here, '../app/package.json'))

/** Overpass at the weight of the game's titles (SIL Open Font Licence), turned into outlines. */
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/overpass/package.json')), 'files/overpass-latin-900-normal.woff'))

const COLOURS: Record<Colour, string> = { ink: '#141414', white: '#FFFFFF', queue: '#FFC72C', door: '#D7263D', brolly: '#1F6FB2', bobble: '#2E8B57', dog: '#8A4B2A' }

/** The icon is drawn on a board this many units across. */
const BOARD = 100

function draw({ d, fill, stroke, strokeWidth }: Shape): string {
  return `<path d="${d}" fill="${fill ? COLOURS[fill] : 'none'}"${stroke ? ` stroke="${COLOURS[stroke]}" stroke-width="${strokeWidth}"` : ''}/>`
}

function person(x: number, y: number, look: Look): string {
  return `<g transform="translate(${x} ${y}) scale(1.05)">${draw({ d: BODY, fill: 'ink' })}${carriedBy(look).map(draw).join('')}</g>`
}

/** Four people on a line. The last one's half off the edge, and so is the line. */
const PEOPLE = person(20, 86, 'plain') + person(44, 86, 'hat') + person(68, 86, 'plain') + person(92, 86, 'bobble')
const LINE = `<path d="M-200 90H300" stroke="${COLOURS.ink}" stroke-width="6"/>`

/** Where a phone cuts a circle out of the icon, the three in front are inside it and the queue carries on past both sides. */
const FRONT_THREE = { x: 44, y: 60, reach: 46 }
const CARRYING_ON = person(-4, 86, 'plain') + person(-28, 86, 'plain') + person(116, 86, 'plain')

const icon: IconArt = ({ safeRadius, ground }) => {
  const background = ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
  if (safeRadius === null)
    return `${background}<g transform="scale(${ICON_UNITS / BOARD})">${PEOPLE}${LINE}</g>`
  const scale = (safeRadius * ICON_UNITS / FRONT_THREE.reach).toFixed(3)
  const middle = ICON_UNITS / 2
  return `${background}<g transform="translate(${middle} ${middle}) scale(${scale}) translate(${-FRONT_THREE.x} ${-FRONT_THREE.y})">${CARRYING_ON}${PEOPLE}${LINE}</g>`
}

/** Android shows only the shape, in white: two people, close enough to be queueing. */
const notificationIcon: IconArt = () => {
  const one = (x: number) => `<path transform="translate(${x} 92) scale(1.75)" d="${BODY}" fill="white"/>`
  return `<g transform="scale(${ICON_UNITS / BOARD})">${one(26)}${one(74)}</g>`
}

/** The end of the name fades, as if the queue goes on out of sight. */
const NAME = [{ text: 'The Queueueue', opacity: 1 }, { text: 'ue', opacity: 0.55 }, { text: 'ue', opacity: 0.28 }]
const SPACING = { kerning: true, letterSpacing: -0.045 }

function drawLogo(size: number, colour: string, fades: boolean): { body: string, bounds: Box } {
  let x = 0
  const body = NAME.map(({ text, opacity }) => {
    const outline = font.getPath(text, x, size * 0.78, size, SPACING).toPathData(2)
    x += font.getAdvanceWidth(text, size, SPACING)
    return `<path d="${outline}" fill="${colour}"${fades && opacity < 1 ? ` opacity="${opacity}"` : ''}/>`
  }).join('')
  return { body, bounds: { x: 0, y: 0, w: Math.ceil(x), h: Math.ceil(size) } }
}

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: drawLogo(1000, '', false).bounds.w / 1000,
  draw: (size, { shadow: fades }) => drawLogo(size, COLOURS.ink, fades),
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: COLOURS.queue,
  logo,
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})

// The same logo for a dark page.
const onInk = drawLogo(200, COLOURS.queue, true)
writeFileSync(path.join(here, 'logo-on-ink.svg'), svgDocument(onInk.bounds, onInk.body, appMeta.name))
console.log(`Wrote ${written.length + 1} brand files.`)
