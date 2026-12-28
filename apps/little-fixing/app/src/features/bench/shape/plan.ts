import type { Shown, Square } from '@ld/little-fixing-core'
import { ACROSS } from '@ld/little-fixing-core'

/** Where everything goes on the mat when you draw something: the squared paper, and what you have to go on beside it. */

export interface Place { x: number, y: number, width: number, height: number }

/** How finely the clue is drawn. It gives way before the squares do, because they are what a thumb has to hit. */
export interface Detail {
  /** One square of the photograph. */
  photo: number
  /** One part of a sketch, along its sizes: they are written down, and not to scale. */
  part: number
  /** A square of a sketch, the other way from its sizes. */
  deep: number
  /** The numbers along a sketch, and the line for all of it. */
  sizes: number
  /** Pixels to a dot of a number. */
  dot: 1 | 2
}
const DETAILS: readonly [Detail, ...Detail[]] = [
  { photo: 7, part: 15, deep: 4, sizes: 30, dot: 2 },
  { photo: 6, part: 13, deep: 4, sizes: 30, dot: 2 },
  { photo: 5, part: 8, deep: 3, sizes: 20, dot: 1 },
]

export interface ShapePlan {
  width: number
  height: number
  /** Art pixels to a square, and the top left corner of the first one. */
  square: number
  x: number
  y: number
  /** The clue, above the paper or to the left of it. Nothing for a half, which is drawn where it belongs. */
  clue: Place | null
  isBeside: boolean
  detail: Detail
}

/** The paper round the squares, and the mat round that. A half has a sign on the edge of it, which wants more. */
export const BORDER = 3
const MARGIN = 4
const SIGN = 10
const LARGEST = 24
const SMALLEST = 5
/** Squares this big are big enough, so the clue is as good as it gets. */
const BIG_ENOUGH = 12
export const PHOTO_BORDER = 4
/** The strip under the squares in a photograph, with something you know the size of in it. */
export const PHOTO_FOOT = 11
export const SKETCH_BORDER = 4

/** How much room the clue wants, when a square of the paper is this big. */
function clueSize(shown: Shown, square: number, isBeside: boolean, detail: Detail): { width: number, height: number } | null {
  switch (shown.kind) {
    case 'half':
      return null
    case 'photograph': {
      const photo = { width: 5 * detail.photo + PHOTO_BORDER * 2, height: 5 * detail.photo + PHOTO_FOOT + PHOTO_BORDER * 2 }
      const real = { width: shown.really * square, height: Math.round(shown.really * square * 0.6) + 8 }
      return isBeside
        ? { width: Math.max(photo.width, real.width), height: photo.height + real.height + 6 }
        : { width: photo.width + real.width + 10, height: Math.max(photo.height, real.height) }
    }
    case 'smudged': {
      const [along, other] = [shown.bands.length * detail.part + SKETCH_BORDER * 2, ACROSS * detail.deep + detail.sizes + SKETCH_BORDER * 2]
      return shown.runs === 'across' ? { width: along, height: other } : { width: other, height: along }
    }
  }
}

/** The biggest squares there is room for, and then the best clue that goes with them. */
export function planShape(width: number, height: number, shown: Shown): ShapePlan {
  const margin = shown.kind === 'half' ? SIGN : MARGIN
  for (let square = LARGEST; square >= SMALLEST; square--) {
    const paper = square * ACROSS + BORDER * 2
    for (const detail of square < BIG_ENOUGH ? DETAILS : DETAILS.slice(0, 1)) {
      for (const isBeside of [false, true]) {
        const clue = clueSize(shown, square, isBeside, detail)
        const across = isBeside && clue ? paper + MARGIN + clue.width : Math.max(paper, clue?.width ?? 0)
        const down = !isBeside && clue ? paper + MARGIN + clue.height : Math.max(paper, clue?.height ?? 0)
        if (across + margin * 2 <= width && down + margin * 2 <= height)
          return { width, height, square, detail, ...placed({ width, height, paper, clue, isBeside, across, down }) }
      }
    }
  }
  // Smaller than any phone. The paper is what matters, so it is all there is.
  return { width, height, square: SMALLEST, detail: DETAILS[0], ...placed({ width, height, paper: SMALLEST * ACROSS + BORDER * 2, clue: null, isBeside: false, across: 0, down: 0 }) }
}

/** All of it in the middle of the mat. */
function placed({ width, height, paper, clue, isBeside, across, down }: {
  width: number
  height: number
  paper: number
  clue: { width: number, height: number } | null
  isBeside: boolean
  across: number
  down: number
}): Pick<ShapePlan, 'x' | 'y' | 'clue' | 'isBeside'> {
  const middle = (room: number, wants: number) => Math.floor((room - wants) / 2)
  if (!clue)
    return { x: middle(width, paper) + BORDER, y: middle(height, paper) + BORDER, clue: null, isBeside: false }
  const [left, top] = [middle(width, across), middle(height, down)]
  return isBeside
    ? { isBeside, clue: { ...clue, x: left, y: middle(height, clue.height) }, x: left + clue.width + MARGIN + BORDER, y: middle(height, paper) + BORDER }
    : { isBeside, clue: { ...clue, x: middle(width, clue.width), y: top }, x: middle(width, paper) + BORDER, y: top + clue.height + MARGIN + BORDER }
}

/** The square under a finger, or the nearest one to it. */
export function squareAt({ x, y, square }: Pick<ShapePlan, 'x' | 'y' | 'square'>, across: number, down: number): Square {
  const near = (place: number) => Math.max(0, Math.min(ACROSS - 1, Math.floor(place / square)))
  return { across: near(across - x), down: near(down - y) }
}

/** From the first corner to wherever you have got to, and whether you are filling them in or rubbing them out. */
export interface Stroke {
  from: Square
  to: Square
  isThere: boolean
  /** One press on each corner, and not a finger that goes from one to the other. */
  isByKey: boolean
}

export function isInStroke({ from, to }: Pick<Stroke, 'from' | 'to'>, { across, down }: Square): boolean {
  const isBetween = (one: number, other: number, it: number) => it >= Math.min(one, other) && it <= Math.max(one, other)
  return isBetween(from.across, to.across, across) && isBetween(from.down, to.down, down)
}

export const isSameSquare = (one: Square, other: Square) => one.across === other.across && one.down === other.down

const ARROWS: Record<string, Square> = {
  ArrowLeft: { across: -1, down: 0 },
  ArrowRight: { across: 1, down: 0 },
  ArrowUp: { across: 0, down: -1 },
  ArrowDown: { across: 0, down: 1 },
}

/** One square along with an arrow key, or to either end of the row. Null for any other key. */
export function afterKey(key: string, { across, down }: Square): Square | null {
  if (key === 'Home' || key === 'End')
    return { across: key === 'Home' ? 0 : ACROSS - 1, down }
  const by = ARROWS[key]
  const near = (place: number) => Math.max(0, Math.min(ACROSS - 1, place))
  return by ? { across: near(across + by.across), down: near(down + by.down) } : null
}
