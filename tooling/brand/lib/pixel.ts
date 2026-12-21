import type { IconArt, LogoArt } from './art'
import sharp from 'sharp'
import { ICON_UNITS } from './art'
import { n } from './outline'

/**
 * Pixel art as vector squares, so an icon drawn from it stays sharp at every size instead of being smoothed when it is
 * resized. Each run of same-coloured pixels on a row becomes one rectangle.
 */
export interface PixelGrid {
  cols: number
  rows: number
  /** Same-coloured pixels side by side on one row. Fully transparent pixels are left out. */
  runs: { x: number, y: number, w: number, colour: string }[]
}

const hex = (value: number) => value.toString(16).padStart(2, '0')

/**
 * Reads a PNG drawn at `cell` screen pixels to one art pixel (an icon of 32 art pixels saved at 1024 has a cell of 32),
 * sampling the middle of each cell.
 */
export async function readPixelGrid(file: string, cell = 1): Promise<PixelGrid> {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const cols = Math.floor(info.width / cell)
  const rows = Math.floor(info.height / cell)
  const runs: PixelGrid['runs'] = []
  for (let y = 0; y < rows; y++) {
    let run: PixelGrid['runs'][number] | null = null
    for (let x = 0; x < cols; x++) {
      const at = ((y * cell + Math.floor(cell / 2)) * info.width + x * cell + Math.floor(cell / 2)) * 4
      const colour = data[at + 3]! < 128 ? null : `#${hex(data[at]!)}${hex(data[at + 1]!)}${hex(data[at + 2]!)}`
      if (run && colour === run.colour) {
        run.w++
        continue
      }
      run = colour ? { x, y, w: 1, colour } : null
      if (run)
        runs.push(run)
    }
  }
  return { cols, rows, runs }
}

/**
 * The grid with every pixel of the given colours left out, for a silhouette with holes in it (a notification icon,
 * where only the shape shows: a ball cut out of a crest).
 */
export function withoutColours(grid: PixelGrid, colours: readonly string[]): PixelGrid {
  const out = new Set(colours.map(colour => colour.toLowerCase()))
  return { ...grid, runs: grid.runs.filter(run => !out.has(run.colour.toLowerCase())) }
}

/** The smallest box round the grid's drawn pixels, in art pixels. */
export function pixelBounds(grid: PixelGrid): { x: number, y: number, w: number, h: number } {
  if (grid.runs.length === 0)
    return { x: 0, y: 0, w: 0, h: 0 }
  const left = Math.min(...grid.runs.map(run => run.x))
  const top = Math.min(...grid.runs.map(run => run.y))
  const right = Math.max(...grid.runs.map(run => run.x + run.w))
  const bottom = Math.max(...grid.runs.map(run => run.y + 1))
  return { x: left, y: top, w: right - left, h: bottom - top }
}

/**
 * The grid as SVG, each art pixel `size` units across, its top-left at (x, y). `crispEdges` keeps neighbouring squares
 * from showing a hairline between them. `colour` draws every pixel in one colour (a one-colour logo).
 */
export function pixelSvg(grid: PixelGrid, size: number, x = 0, y = 0, colour?: string): string {
  const rects = grid.runs.map(run => `<rect x="${n(x + run.x * size)}" y="${n(y + run.y * size)}" width="${n(run.w * size)}" height="${n(size)}" fill="${colour ?? run.colour}"/>`)
  return `<g shape-rendering="crispEdges">${rects.join('')}</g>`
}

/**
 * An icon that is a whole pixel-art picture, and a smaller emblem from it for where a mask cuts round the art (Android's
 * adaptive icon, the maskable web icon): the emblem's drawn pixels are centred and shrunk until they sit inside the
 * safe circle. The picture is square and fills the icon; it ignores `ground`, which is for the emblem.
 */
export function pixelSceneIcon({ scene, emblem }: { scene: PixelGrid, emblem: PixelGrid }): IconArt {
  return ({ safeRadius, ground }) => {
    if (safeRadius === null && ground !== null)
      return pixelSvg(scene, ICON_UNITS / scene.cols)
    const box = pixelBounds(emblem)
    const radius = (safeRadius ?? 0.5) * ICON_UNITS
    const size = radius / (Math.hypot(box.w, box.h) / 2)
    const x = ICON_UNITS / 2 - (box.x + box.w / 2) * size
    const y = ICON_UNITS / 2 - (box.y + box.h / 2) * size
    return `${ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''}${pixelSvg(emblem, size, x, y)}`
  }
}

/**
 * A pixel-art logo. An em is `pixelsPerEm` art pixels, so the logo is sized like a word set at a font size. Without
 * its accent (`logo-mono.svg`), every pixel is drawn in `mono`.
 */
export function pixelLogo({ grid, label, mono, pixelsPerEm = 16 }: { grid: PixelGrid, label: string, mono: string, pixelsPerEm?: number }): LogoArt {
  const box = pixelBounds(grid)
  return {
    label,
    widthPerEm: box.w / pixelsPerEm,
    draw(fontSize, options) {
      const size = fontSize / pixelsPerEm
      return {
        body: pixelSvg(grid, size, -box.x * size, -box.y * size, options.shadow ? undefined : mono),
        bounds: { x: 0, y: 0, w: Math.ceil(box.w * size), h: Math.ceil(box.h * size) },
      }
    },
  }
}
