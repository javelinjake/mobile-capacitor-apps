import type { Board } from '../bench/boards'
import type { Drawing } from '../bench/drawing'
import type { GearsState } from '../bench/gears'
import type { PlateState } from '../bench/plate'
import type { ShapeState } from '../bench/shape'
import type { Packing } from './plates'
import { hashSeed } from '@ld/utils/random/rng'
import { hasOneAnswer, makeBoard } from '../bench/board-maker'
import { ACROSS, isInOnePiece, shownOf, underTheSmudge, workOut } from '../bench/drawing'
import { makeDrawing, makeHalf } from '../bench/drawing-maker'
import { howItFilled, isAllOn } from '../bench/plate'
import { countWrong } from '../bench/shape'
import { dayOf } from './dates'
import { GEARS, HALF_EVERY } from './numbers'
import { bestWays, isAPuzzle, makePacking } from './plates'

/**
 * The puzzle of the day: a plate to pack, a board of gears, or a drawing with a number or half of it missing, one after another. It is
 * made from the date and nothing else, so it is the same for everybody, and there is exactly one best answer to it.
 */

export type PuzzleKind = 'plate' | 'gears' | 'drawing'

export type Puzzle
  = | { kind: 'plate', date: string, packing: Packing }
    | { kind: 'gears', date: string, board: Board }
    | { kind: 'drawing', date: string, drawing: Drawing }

/** What you have made of it so far, on the page. */
export type Work = PlateState | GearsState | ShapeState

const KINDS: readonly PuzzleKind[] = ['plate', 'gears', 'drawing']

/** Round and round, on either side of the first day. */
const kindOn = (day: number): PuzzleKind => KINDS[((day % KINDS.length) + KINDS.length) % KINDS.length]!

/** Two gears are no puzzle to somebody who has mended a lighthouse. More than half of all boards take three or more, so a few goes are plenty. */
function boardFor(seed: number): Board {
  let board = makeBoard(seed)
  for (let tries = 1; board.answer.length < GEARS.fewest && tries < GEARS.tries; tries++)
    board = makeBoard(hashSeed(seed, `again-${tries}`))
  return board
}

/** Every so many times that a drawing comes round, it is the half that is left of something. */
const isHalf = (day: number): boolean => Math.floor(day / KINDS.length) % HALF_EVERY === 0

/** The puzzle for a date, as it is in London. Null for anything that is not a date. */
export function puzzleFor(date: string): Puzzle | null {
  const day = dayOf(date)
  if (day === null)
    return null
  const seed = hashSeed(day, 'puzzle-of-the-day')
  switch (kindOn(day)) {
    case 'plate': return { kind: 'plate', date, packing: makePacking(seed) }
    case 'gears': return { kind: 'gears', date, board: boardFor(seed) }
    case 'drawing': return { kind: 'drawing', date, drawing: isHalf(day) ? makeHalf(seed) : makeDrawing(seed) }
  }
}

/** Every piece on and lying as low as it goes, the last gear going the way it should, or not a square wrong. */
export function isWorkedOut(work: Work): boolean {
  if ('pieces' in work)
    return isAllOn(work) && howItFilled(work) === 'neat'
  return 'board' in work ? work.turned?.goes === 'right' : countWrong(work) === 0
}

/** How many best answers there are. The page never asks: the rules made it so there is one, and this is how a test knows. */
export function bestAnswers(puzzle: Puzzle): number {
  switch (puzzle.kind) {
    case 'plate': return isAPuzzle(puzzle.packing) ? bestWays(puzzle.packing.size, puzzle.packing.blocks).length : 0
    case 'gears': return hasOneAnswer(puzzle.board) ? 1 : 0
    case 'drawing': return puzzle.drawing.clue.kind === 'half' ? halvesThatFit(puzzle.drawing) : lengthsThatFit(puzzle.drawing)
  }
}

/** The other half is only ever the one thing, as long as what that makes is the drawing, and is one print. */
function halvesThatFit(drawing: Drawing): number {
  const rows = workOut(shownOf(drawing))
  return isInOnePiece(rows) && rows.every((row, down) => row === drawing.rows[down]) ? 1 : 0
}

/** Each length there could be under the smudge, tried in turn: it has to add up, and come out as one print the same as the drawing. */
function lengthsThatFit(drawing: Drawing): number {
  const shown = shownOf(drawing)
  if (shown.kind !== 'smudged' || shown.bands.filter(({ squares }) => squares === null).length !== 1)
    return 0
  return Array.from({ length: ACROSS }, (_, index) => index + 1).filter((length) => {
    const bands = shown.bands.map(band => ({ ...band, squares: band.squares ?? length }))
    const rows = workOut({ ...shown, bands })
    return underTheSmudge({ whole: shown.whole, sizes: bands.map(({ squares }) => squares) }) === 0
      && isInOnePiece(rows) && rows.every((row, down) => row === drawing.rows[down])
  }).length
}
