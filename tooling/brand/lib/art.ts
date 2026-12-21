import type { Font } from 'opentype.js'
import type { Box } from './outline'
import { n, textTile, turnedBounds } from './outline'

/** Icon artwork is drawn in a square this many units across, whatever size it is shown at. */
export const ICON_UNITS = 1024

export interface IconOptions {
  /**
   * When set, the art must fit inside a circle of this radius (a share of the square) about the centre, because a
   * mask will cut round it. Null: draw it at its full size.
   */
  safeRadius: number | null
  /** The colour behind the art, filling the square. Null: transparent. */
  ground: string | null
}

/** An app icon: SVG markup for a square `ICON_UNITS` across. */
export type IconArt = (options: IconOptions) => string

/**
 * A letter on a tilted tile, centred on the ground: the shape of a sticker on a box. Measures are for the 1024 square.
 * With a safe radius, the whole tile shrinks until its corners are inside the circle. `cutOut` leaves the letter as a
 * hole in the tile instead of drawing it, for a notification icon, where Android shows only the shape.
 */
export function letterTileIcon({ font, letter, tile, letters, fontSize = 540, padY = 85, padX = 140, degrees = -6, cutOut = false }: {
  font: Font
  letter: string
  tile: string
  letters: string
  fontSize?: number
  padY?: number
  padX?: number
  degrees?: number
  cutOut?: boolean
}): IconArt {
  return ({ safeRadius, ground }) => {
    const plain = textTile(font, letter, fontSize, padY, padX)
    const halfDiagonal = Math.hypot(plain.w, plain.h) / 2
    const scale = safeRadius === null ? 1 : Math.min(1, (safeRadius * ICON_UNITS) / halfDiagonal)
    const art = textTile(font, letter, fontSize * scale, padY * scale, padX * scale)
    const centre = ICON_UNITS / 2
    const x = centre - art.w / 2
    const y = centre - art.h / 2
    const box = `x="${n(x)}" y="${n(y)}" width="${n(art.w)}" height="${n(art.h)}"`
    const letterPath = (fill: string) => `<path transform="translate(${n(x)} ${n(y)})" d="${art.d}" fill="${fill}"/>`
    const drawn = cutOut
      ? `<mask id="letter-cut"><rect ${box} fill="white"/>${letterPath('black')}</mask><rect ${box} fill="${tile}" mask="url(#letter-cut)"/>`
      : `<rect ${box} fill="${tile}"/>${letterPath(letters)}`
    return `${ground ? `<rect width="${ICON_UNITS}" height="${ICON_UNITS}" fill="${ground}"/>` : ''
    }<g transform="rotate(${degrees} ${centre} ${centre})">${drawn}</g>`
  }
}

/** A logo drawn at a font size: its SVG markup and the box it fits in (its own units, which can start below 0). */
export interface LogoArt {
  label: string
  draw: (fontSize: number, options: { shadow: boolean }) => { body: string, bounds: Box }
  /** How wide the tile is at a font size of 1, to size the logo to a space. */
  widthPerEm: number
}

/**
 * A word on a tilted tile with a hard offset shadow. Every measure is a share of the font size (em), the same as the
 * CSS of `Wordmark` in `@ld/ui`, so the files match the logo in the app.
 */
export function tiledWordmark({ font, text, label, tile, letters, accent, padY = 0.28, padX = 0.38, shadow = 0.14, degrees = -3 }: {
  font: Font
  text: string
  /** What a screen reader says: the name as written, not the capitals. */
  label: string
  tile: string
  letters: string
  accent: string
  padY?: number
  padX?: number
  shadow?: number
  degrees?: number
}): LogoArt {
  return {
    label,
    widthPerEm: textTile(font, text, 1, padY, padX).w,
    draw(fontSize, options) {
      const art = textTile(font, text, fontSize, padY * fontSize, padX * fontSize)
      const offset = shadow * fontSize
      const rects = [{ x: 0, y: 0, w: art.w, h: art.h }, ...(options.shadow ? [{ x: offset, y: offset, w: art.w, h: art.h }] : [])]
      const bounds = turnedBounds(rects, art.w / 2, art.h / 2, degrees)
      const body = `<g transform="rotate(${degrees} ${n(art.w / 2)} ${n(art.h / 2)})">${
        options.shadow ? `<rect x="${n(offset)}" y="${n(offset)}" width="${n(art.w)}" height="${n(art.h)}" fill="${accent}"/>` : ''
      }<rect width="${n(art.w)}" height="${n(art.h)}" fill="${tile}"/><path d="${art.d}" fill="${letters}"/></g>`
      return { body, bounds }
    },
  }
}
