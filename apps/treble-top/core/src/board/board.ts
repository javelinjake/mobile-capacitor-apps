import type { Bed, Board, Point } from './types'
import { BOARD } from '../numbers'

/** Clockwise from the top. */
export const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const
const PLACES = NUMBERS.length
const DEGREES = 360 / PLACES

/** Every other bed is dark, and the dark ones have the red trebles and doubles. */
export const RED_NUMBERS: ReadonlySet<number> = new Set(NUMBERS.filter((_, place) => place % 2 === 0))

export const PLAIN_BOARD: Board = { ...BOARD, wider: {}, turned: 0 }

export function distance(point: Point): number {
  return Math.sqrt(point.x * point.x + point.y * point.y)
}

/** How far a treble reaches either side of the middle of its ring. */
export function trebleRing(board: Board, number: number): { from: number, to: number } {
  const middle = (board.trebleFrom + board.trebleTo) / 2
  const half = (board.trebleTo - board.trebleFrom) / 2 * (board.wider[number] ?? 1)
  return { from: middle - half, to: middle + half }
}

/** The number at a spot. Right and down are positive, as on a screen. */
function numberAt(point: Point, board: Board): number {
  const degrees = Math.atan2(point.x, -point.y) * 180 / Math.PI
  const place = Math.floor((degrees + 360 + DEGREES / 2) % 360 / DEGREES)
  return NUMBERS[(place + PLACES - board.turned % PLACES) % PLACES]!
}

/** What a dart at this spot has hit, on the board as it is now. */
export function hitAt(point: Point, board: Board = PLAIN_BOARD): Bed {
  const out = distance(point)
  if (out <= board.bull)
    return { kind: 'bull', number: 25, times: 2 }
  if (out <= board.outer)
    return { kind: 'outer', number: 25, times: 1 }
  if (out > board.edge)
    return { kind: 'miss', number: 0, times: 0 }
  const number = numberAt(point, board)
  const treble = trebleRing(board, number)
  if (out >= treble.from && out <= treble.to)
    return { kind: 'treble', number, times: 3 }
  return out >= board.doubleFrom ? { kind: 'double', number, times: 2 } : { kind: 'single', number, times: 1 }
}

/** The middle of a bed, for aiming at it. */
export function spotOn(number: number, out: number, board: Board = PLAIN_BOARD): Point {
  const place = NUMBERS.findIndex(each => each === number) + board.turned
  const radians = place * DEGREES * Math.PI / 180
  return { x: Math.sin(radians) * out, y: -Math.cos(radians) * out }
}
