import type { Place } from '@ld/high-tide-core'
import type { Margin } from './flat/contours'
import { LONG, SHORE, SQUARE, WIDE } from '@ld/high-tide-core'

/** Where a beach sits on a canvas: how many pixels a unit is, and where its top left corner goes. In CSS pixels. */
export interface View {
  scale: number
  left: number
  top: number
  width: number
  height: number
  /** Whether there is sea to spare under the title for a few little waves. */
  hasCrests: boolean
}

export interface Room {
  width: number
  height: number
  /** Pixels down from the top taken by the title, over the sea. */
  title: number
  /** Pixels up from the bottom taken by the panel, over the back of the beach. */
  panel: number
}

/** Where the highest of the little waves drawn on the sea is, in units. */
const HIGHEST_CREST = 90

/**
 * The biggest beach that shows all of its sand between the title and the panel. The sea stretches or shrinks to fill what
 * is above it, and a wide screen shows more sand at the sides, which is only for looking at.
 */
export function fitBeach({ width, height, title, panel }: Room): View {
  const forSand = height - title - panel
  const scale = Math.max(0.3, Math.min(width / WIDE, forSand / (LONG - SHORE)))
  const top = height - panel - LONG * scale
  return { scale, left: (width - WIDE * scale) / 2, top, width, height, hasCrests: title === 0 || top + HIGHEST_CREST * scale > title }
}

/** What a cropped picture shows, in units down the beach: the castle, and enough above it for the digging. */
const CROPPED = 240
const UNDER_CASTLE = 10

/**
 * A picture of the part of a beach that matters, as wide as the box if it can be: the sand down to the castle's bottom,
 * which sits just above whatever covers the bottom of the picture.
 */
export function cropToCastle({ width, height, castleBottom, covered }: { width: number, height: number, castleBottom: number, covered: number }): View {
  const seen = height - covered
  const scale = Math.max(0.3, Math.min(width / WIDE, seen / CROPPED))
  return { scale, left: (width - WIDE * scale) / 2, top: seen - (castleBottom + UNDER_CASTLE) * scale, width, height, hasCrests: true }
}

export const toBeach = ({ scale, left, top }: View, x: number, y: number): Place => ({ x: (x - left) / scale, y: (y - top) / scale })

/** Squares to add at the edges so the canvas is covered. */
export function marginFor({ scale, left, top, height }: View, past: Margin['past']): Margin {
  const squares = (pixels: number) => Math.max(1, Math.ceil(pixels / scale / SQUARE) + 1)
  return { sides: squares(left), above: squares(top), below: squares(height - top - LONG * scale), past }
}

/** How far to lift the picture so the castle can be seen above a taller panel. */
export function liftFor({ scale, top, height }: View, castleBottom: number, panel: number): number {
  return Math.max(0, Math.round(top + castleBottom * scale - (height - panel)))
}
