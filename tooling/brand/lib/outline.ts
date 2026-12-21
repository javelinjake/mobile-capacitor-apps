import type { Font } from 'opentype.js'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import opentype from 'opentype.js'

/** Letters as outlines, and the boxes round them. Pure apart from reading a font file. */

const require = createRequire(import.meta.url)

/** Reads a .ttf, .otf or .woff file (not .woff2). */
export function loadFont(file: string): Font {
  const bytes = readFileSync(file)
  return opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
}

/** Archivo Black (SIL Open Font Licence), the face of the placeholder brand every new app starts with. */
export function placeholderFont(): Font {
  const dir = path.join(path.dirname(require.resolve('@fontsource/archivo-black/package.json')), 'files')
  return loadFont(path.join(dir, 'archivo-black-latin-400-normal.woff'))
}

/** A number for an SVG attribute: two decimals at most. */
export const n = (value: number) => Number(value.toFixed(2))

export interface Box { x: number, y: number, w: number, h: number }

export interface Tile {
  w: number
  h: number
  /** The letters as an SVG path, placed inside the tile (its top-left is 0, 0). */
  d: string
}

/**
 * Text on a tile, laid out the way a browser does with `line-height: 1`: the font's ascent and descent centred in a
 * line box as tall as the font size, then the padding round it. So an SVG made here matches the same thing in CSS.
 */
export function textTile(font: Font, text: string, fontSize: number, padY: number, padX: number): Tile {
  const missing = [...new Set([...text].filter(letter => font.charToGlyph(letter).index === 0))]
  if (missing.length > 0)
    throw new Error(`The font has no letter for ${missing.map(letter => `"${letter}"`).join(', ')}, so it would be drawn as an empty box. Load a font that has it with loadFont(file).`)
  const scale = fontSize / font.unitsPerEm
  const ascent = font.ascender * scale
  const descent = -font.descender * scale
  const baseline = padY + (fontSize - (ascent + descent)) / 2 + ascent
  const width = font.getAdvanceWidth(text, fontSize, { kerning: true })
  const d = font.getPath(text, padX, baseline, fontSize, { kerning: true }).toPathData(2)
  return { w: width + 2 * padX, h: fontSize + 2 * padY, d }
}

/** The box round some rectangles once they are turned about a point, widened to whole units. */
export function turnedBounds(rects: Box[], cx: number, cy: number, degrees: number): Box {
  const angle = (degrees * Math.PI) / 180
  const corners = rects.flatMap(r => [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x, y: r.y + r.h }, { x: r.x + r.w, y: r.y + r.h }])
  const xs = corners.map(({ x, y }) => cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle))
  const ys = corners.map(({ x, y }) => cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle))
  const left = Math.floor(Math.min(...xs))
  const top = Math.floor(Math.min(...ys))
  return { x: left, y: top, w: Math.ceil(Math.max(...xs)) - left, h: Math.ceil(Math.max(...ys)) - top }
}

/** A whole SVG file. `size` is the size it is drawn at; the view box is the drawing's own units. */
export function svgDocument(view: Box, body: string, label: string, size?: { w: number, h: number }): string {
  const { w, h } = size ?? view
  const safe = label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(view.x)} ${n(view.y)} ${n(view.w)} ${n(view.h)}" width="${n(w)}" height="${n(h)}" role="img" aria-label="${safe}"><title>${safe}</title>${body}</svg>\n`
}
