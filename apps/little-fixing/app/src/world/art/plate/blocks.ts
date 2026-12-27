import type { Block } from '@ld/little-fixing-core'
import type { Stuff } from '../mat/carve'
import type { Brush } from '../paint'
import type { Area, Scale } from './plan'
import { icon, ICON_SIZE } from '../icons'
import { BRASS } from '../mat/paints'
import { box, CREAM, PLUM } from '../paint'

/** One thing on a plate: a block of plastic with a line round every square of it, so that its height can be counted, and what it is on the top. */

export interface BlockLook {
  /** What it is, or nothing for a plain block. */
  item?: string
  /** It is the one the plate takes its time from. */
  isTallest?: boolean
  isChosen?: boolean
  /** Pixels off the ground. */
  lift?: number
  /** Only this many pixels of it are printed so far. */
  made?: number
}

/** Pixels across the clock on the tallest. */
const CLOCK = 9

const tall = (scale: Scale, [,, up]: Block, made = Number.POSITIVE_INFINITY) => Math.min(up * scale.up, made)

/** `x` and `y` are the back left corner of it, on the ground. */
export function paintBlock(brush: Brush, scale: Scale, stuff: Stuff, x: number, y: number, now: Block, { item, isTallest, isChosen, lift = 0, made }: BlockLook = {}) {
  const [lit, face, shade, edge] = stuff
  const [across, along] = now
  const [wide, deep, high] = [across * scale.across, along * scale.along, tall(scale, now, made)]
  const top = y - high - lift
  const front = top + deep

  if (isChosen)
    box(brush, CREAM, x - 2, top - 2, wide + 4, deep + high + 4)
  box(brush, PLUM, x - 1, top - 1, wide + 2, deep + high + 2)
  box(brush, face, x, top, wide, deep)
  box(brush, shade, x, front, wide, high)
  // A line round every square, on the top and down the front.
  for (let square = 1; square < along; square++)
    box(brush, shade, x, top + square * scale.along, wide, 1)
  for (let square = 1; square < across; square++) {
    box(brush, shade, x + square * scale.across, top, 1, deep)
    box(brush, edge, x + square * scale.across, front, 1, high)
  }
  for (let square = 1; square * scale.up < high; square++)
    box(brush, edge, x, front + high - square * scale.up, wide, 1)
  // The light is from the top left, and catches the edges.
  const glint = isTallest ? BRASS.lit : lit
  box(brush, glint, x, top, wide, isTallest ? 2 : 1)
  box(brush, glint, x, top, isTallest ? 2 : 1, deep)
  if (high > 0) {
    box(brush, glint, x, front - (isTallest ? 1 : 0), wide, isTallest ? 2 : 1)
    if (isTallest)
      box(brush, glint, x + wide - 2, top, 2, deep)
  }
  // On the smallest there is only room to see what shape it is, which matters more.
  if (item && scale.along + scale.up >= 10 && deep + high >= 9)
    paintItem(brush, item, x, top, wide, deep, high)
  if (isTallest)
    paintClock(brush, x + wide - CLOCK, top - 2)
}

/** In the middle of the top, or a little down the front when the top is not deep enough for it. */
function paintItem(brush: Brush, item: string, x: number, top: number, wide: number, deep: number, high: number) {
  const room = Math.max(deep, Math.min(deep + high, ICON_SIZE))
  brush.drawImage(icon(item), x + Math.floor((wide - ICON_SIZE) / 2), top + Math.floor((room - ICON_SIZE) / 2))
}

/** A little clock face on the corner of the tallest, because that is the one that takes the time. */
function paintClock(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 2, y, 5, 9)
  box(brush, PLUM, x + 1, y + 1, 7, 7)
  box(brush, PLUM, x, y + 2, 9, 5)
  box(brush, CREAM, x + 2, y + 1, 5, 7)
  box(brush, CREAM, x + 1, y + 2, 7, 5)
  box(brush, PLUM, x + 4, y + 2, 1, 3)
  box(brush, PLUM, x + 4, y + 4, 3, 1)
}

/** Dots round where a thing goes, or round one that something else is in front of. */
export function dotted(brush: Brush, colour: string, { x, y, width, height }: Area) {
  for (let across = 0; across < width; across += 2) {
    box(brush, colour, x + across, y, 1, 1)
    box(brush, colour, x + width - 1 - across, y + height - 1, 1, 1)
  }
  for (let down = 0; down < height; down += 2) {
    box(brush, colour, x, y + height - 1 - down, 1, 1)
    box(brush, colour, x + width - 1, y + down, 1, 1)
  }
}
