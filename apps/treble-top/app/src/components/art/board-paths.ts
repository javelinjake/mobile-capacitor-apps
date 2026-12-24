import type { Board, Point } from '@ld/treble-top-core'
import { NUMBERS, SIGHT, trebleRing } from '@ld/treble-top-core'

/** The board is drawn in a box this big, with its middle in the middle. The number ring only just fits. */
export const BOX = { width: 390, height: 392, middle: 195 } as const
export const VIEW_BOX = `0 0 ${BOX.width} ${BOX.height}`
export const DEGREES_A_BED = 360 / NUMBERS.length

const px = (mm: number) => mm * SIGHT.pixelsPerMm
/** To two places, which is more than a screen can show. */
const tidy = (value: number) => Math.round(value * 100) / 100

export const radius = (mm: number) => tidy(px(mm))

/** A place on the board, given in millimetres, as a place in the box. */
export const placed = ({ x, y }: Point) => ({ x: tidy(BOX.middle + px(x)), y: tidy(BOX.middle + px(y)) })

function onCircle(mm: number, degrees: number): string {
  const radians = degrees * Math.PI / 180
  return `${tidy(BOX.middle + px(mm) * Math.sin(radians))} ${tidy(BOX.middle - px(mm) * Math.cos(radians))}`
}

/** Part of a ring, between two distances from the middle, one bed wide. `place` counts clockwise from the top. */
export function bedPath(from: number, to: number, place: number): string {
  const left = (place - 0.5) * DEGREES_A_BED
  const right = left + DEGREES_A_BED
  return `M${onCircle(to, left)}A${radius(to)} ${radius(to)} 0 0 1 ${onCircle(to, right)}`
    + `L${onCircle(from, right)}A${radius(from)} ${radius(from)} 0 0 0 ${onCircle(from, left)}Z`
}

/** Along the middle of a ring, most of the way across a bed: the mark on a red one. */
export function linePath(from: number, to: number, place: number): string {
  const out = (from + to) / 2
  const half = DEGREES_A_BED / 2 - 1.4
  const middle = place * DEGREES_A_BED
  return `M${onCircle(out, middle - half)}A${radius(out)} ${radius(out)} 0 0 1 ${onCircle(out, middle + half)}`
}

export interface BedPaths {
  number: number
  isRed: boolean
  isWide: boolean
  whole: string
  treble: string
  double: string
  /** Down the middle of the treble and the double. */
  lines: string
}

/** Every bed on a board, as the mats have made it. The board is always drawn the right way up and turned afterwards. */
export function bedPaths(board: Board): BedPaths[] {
  return NUMBERS.map((number, place) => {
    const treble = trebleRing(board, number)
    return {
      number,
      isRed: place % 2 === 0,
      isWide: (board.wider[number] ?? 1) > 1,
      whole: bedPath(0, board.edge, place),
      treble: bedPath(treble.from, treble.to, place),
      double: bedPath(board.doubleFrom, board.edge, place),
      lines: linePath(treble.from, treble.to, place) + linePath(board.doubleFrom, board.edge, place),
    }
  })
}

const NUMBER_RING = 165
/** Where a number is written, its middle a little above the line it sits on. */
export function numberPlace(place: number) {
  const radians = place * DEGREES_A_BED * Math.PI / 180
  return { x: tidy(BOX.middle + NUMBER_RING * Math.sin(radians)), y: tidy(BOX.middle - NUMBER_RING * Math.cos(radians) + 6) }
}
