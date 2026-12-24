/**
 * Little Fixing's artwork. `pnpm --filter @ld/app-little-fixing brand:build` draws every logo, icon, favicon, store image
 * and launch screen from it with `tooling/brand` (docs/brand.md).
 *
 * The icon: you, from the game's own pixels, on the handheld's sand plastic with its printed layers. The logo: the name in
 * the game's own letters, with the F that never got printed.
 */
import type { IconArt, LogoArt, PixelGrid } from '../../../tooling/brand/index'
import { createRequire } from 'node:module'
import path from 'node:path'
import { buildBrand, ICON_UNITS, loadFont, pixelBounds, pixelSvg, textTile, withoutColours } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'
import { PLAYER_COLOURS, PLAYER_PORTRAIT } from '../app/src/world/art/people'

const here = import.meta.dirname
const require = createRequire(path.resolve(here, '../app/package.json'))
// Jersey 15 (SIL Open Font Licence), turned into outlines.
const font = loadFont(path.join(path.dirname(require.resolve('@fontsource/jersey-15/package.json')), 'files/jersey-15-latin-400-normal.woff'))

const SAND = appMeta.backgroundColor
const LAYER = '#dfc088'
const EDGE = '#b98f55'
const PLUM = '#35294c'
/** The eyes get a colour of their own here, so the notification icon can cut them out of the shape. */
const EYES = '#2a1f3e'

const portrait: PixelGrid = {
  cols: PLAYER_PORTRAIT[0]!.length,
  rows: PLAYER_PORTRAIT.length,
  runs: PLAYER_PORTRAIT.flatMap((row, y) => [...row].flatMap((letter, x) => letter === '.' ? [] : [{ x, y, w: 1, colour: letter === 'E' ? EYES : PLAYER_COLOURS[letter]! }])),
}

/** The lines a 3D printer leaves, across the whole square. */
function plastic(ground: string) {
  const layers = Array.from({ length: 32 }, (_, line) => `<rect y="${line * 32 + 20}" width="${ICON_UNITS}" height="12" fill="${LAYER}"/>`)
  return `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>${layers.join('')}`
}

/** Shoulders on the bottom edge of the square, or the head alone and centred where a mask cuts round it. */
function you(grid: PixelGrid, safeRadius: number | null): string {
  if (safeRadius === null) {
    const size = 50
    return pixelSvg(grid, size, (ICON_UNITS - grid.cols * size) / 2, ICON_UNITS - grid.rows * size)
  }
  const head = { ...grid, runs: grid.runs.filter(run => run.y < 14) }
  const box = pixelBounds(head)
  const size = safeRadius * ICON_UNITS / (Math.hypot(box.w, box.h) / 2)
  return pixelSvg(head, size, ICON_UNITS / 2 - (box.x + box.w / 2) * size, ICON_UNITS / 2 - (box.y + box.h / 2) * size)
}

const icon: IconArt = ({ safeRadius, ground }) => `${ground ? plastic(ground) : ''}${you(portrait, safeRadius)}`

/** Android shows only the shape: the head, with the eyes and the hat’s band cut out. */
const notificationIcon: IconArt = ({ safeRadius }) => you(withoutColours(portrait, [EYES, PLAYER_COLOURS.D!]), safeRadius ?? 0.5)

/** Shares of the font size: the box where the F should be, and the gaps either side of it. */
const HOLE = { width: 0.36, height: 0.62, line: 0.06, before: 0.2, after: 0.07 }

const logo: LogoArt = {
  label: appMeta.name,
  widthPerEm: textTile(font, 'Little', 1, 0, 0).w + HOLE.before + HOLE.width + HOLE.after + textTile(font, 'ixing', 1, 0, 0).w,
  draw(fontSize, { shadow }) {
    const little = textTile(font, 'Little', fontSize, 0, 0)
    const ixing = textTile(font, 'ixing', fontSize, 0, 0)
    const hole = { x: little.w + HOLE.before * fontSize, w: HOLE.width * fontSize, h: HOLE.height * fontSize, line: HOLE.line * fontSize }
    const rest = hole.x + hole.w + HOLE.after * fontSize
    const y = fontSize * 0.79 - hole.h
    const body = [
      `<path d="${little.d}" fill="${PLUM}"/>`,
      `<rect x="${hole.x + hole.line / 2}" y="${y + hole.line / 2}" width="${hole.w - hole.line}" height="${hole.h - hole.line}" fill="none" stroke="${shadow ? EDGE : PLUM}" stroke-width="${hole.line}" stroke-dasharray="${hole.line * 2} ${hole.line}"/>`,
      `<path transform="translate(${rest} 0)" d="${ixing.d}" fill="${PLUM}"/>`,
    ]
    return { body: body.join(''), bounds: { x: 0, y: 0, w: Math.ceil(rest + ixing.w), h: Math.ceil(fontSize) } }
  },
}

const written = await buildBrand({
  appDir: path.resolve(here, '../app'),
  brandDir: here,
  name: appMeta.name,
  icon,
  notificationIcon,
  iconGround: SAND,
  logo,
  banner: { ground: SAND },
  splash: { ground: SAND, share: 0.5 },
})
console.log(`Wrote ${written.length} brand files.`)
