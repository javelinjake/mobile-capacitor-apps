import type { BenchResult } from '../rules/types'
import type { Drawing } from './drawing'
import type { BenchSkill, Knack } from './types'
import { ACROSS, GONE, NOT_THERE, onItsSide, shownOf, THERE } from './drawing'
import { SHAPE } from './numbers'
import { drawings } from './shapes'

/**
 * No hole to measure. The old part has gone, so you draw the new one on ten squares by ten, from the half that is left, an
 * old photograph, or a drawing with a smudge on it.
 */

/** Counted from nothing, along and down. */
export interface Square { across: number, down: number }

export interface ShapeState {
  /** What a page may show of it is `shownOf(drawing)`. The rest is the answer. */
  drawing: Drawing
  /** Yours so far, a row at a time. */
  rows: string[]
  /** How many squares were wrong the last time you held it up. Nothing once you have changed it. */
  wrong: number | null
  isSettled: boolean
}

export type ShapeMove
  /** Everything from one corner to the other: the same square twice for just the one. */
  = | { do: 'draw', from: Square, to: Square, isThere: boolean }
    | { do: 'start-again' }
    /** "Hold it up", as often as you like. */
    | { do: 'hold-up' }
    /** Print it like this. */
    | { do: 'settle' }

/** A drawing on the mat, whoever it is for: a repair, or the puzzle of the day. */
export function onTheMat(drawing: Drawing): ShapeState {
  return { drawing, rows: firstRows(drawing), wrong: null, isSettled: false }
}

/** An empty page, or the half that is still there. */
function firstRows(drawing: Drawing): string[] {
  const shown = shownOf(drawing)
  return shown.kind === 'half' ? shown.rows.map(row => row.replaceAll(GONE, NOT_THERE)) : drawing.rows.map(() => NOT_THERE.repeat(ACROSS))
}

/** The half that is still there is a real thing, so you cannot rub it out. */
export function isYours({ drawing }: Pick<ShapeState, 'drawing'>, { across, down }: Square): boolean {
  const shown = shownOf(drawing)
  return shown.kind !== 'half' || shown.rows[down]?.[across] === GONE
}

const differences = (one: readonly string[], other: readonly string[]) => one.reduce((sum, row, down) => sum + [...row].filter((square, across) => square !== other[down]![across]).length, 0)

/** How far a drawing can go, up and down the paper, with none of it off the edge. */
function roomFor(rows: readonly string[]): number[] {
  const isDrawn = (row: string) => row.includes(THERE)
  const [above, below] = [rows.findIndex(isDrawn), ACROSS - 1 - rows.findLastIndex(isDrawn)]
  return Array.from({ length: above + below + 1 }, (_, index) => index - above)
}
const movedBy = (rows: readonly string[], across: number, down: number): string[] =>
  rows.map((row, index) => [...row].map((_, square) => rows[index - down]?.[square - across] ?? NOT_THERE).join(''))

/**
 * What yours is held against. A sketch gives the sizes, and not where on the paper to begin, so one that is right is right
 * wherever you drew it. The half that is left and a photograph both fill the paper, so with those there is only one place.
 */
function rightRows({ drawing, rows }: Pick<ShapeState, 'drawing' | 'rows'>): readonly string[] {
  if (drawing.clue.kind !== 'smudged')
    return drawing.rows
  return roomFor(drawing.rows)
    .flatMap(down => roomFor(onItsSide(drawing.rows)).map(across => movedBy(drawing.rows, across, down)))
    .reduce<readonly string[]>((nearest, moved) => differences(rows, moved) < differences(rows, nearest) ? moved : nearest, drawing.rows)
}

export function countWrong(state: Pick<ShapeState, 'drawing' | 'rows'>): number {
  return differences(state.rows, rightRows(state))
}

/**
 * What to light: every square to change the first time, and once you have a feel for it the whole of any row with something
 * wrong in it, less whatever is still there from before, which was never yours to change.
 */
export function litSquares(state: Pick<ShapeState, 'drawing' | 'rows'>, knack: Knack): Square[] {
  if (knack === 'learning')
    return []
  const right = rightRows(state)
  return state.rows.flatMap((row, down) => row === right[down]
    ? []
    : [...row].flatMap((square, across) => (knack === 'new' && square === right[down]![across]) || !isYours(state, { across, down }) ? [] : [{ across, down }]))
}

export function howItFits(wrong: number): BenchResult {
  if (wrong === 0)
    return 'neat'
  return wrong <= SHAPE.wrongStillFine ? 'fine' : 'sticks-out'
}

const isSame = (one: readonly string[], other: readonly string[]) => one.every((row, down) => row === other[down])

function draw(state: ShapeState, { from, to, isThere }: Extract<ShapeMove, { do: 'draw' }>): ShapeState {
  const shown = shownOf(state.drawing)
  const isBetween = (one: number, other: number, it: number) => it >= Math.min(one, other) && it <= Math.max(one, other)
  const isLocked = (across: number, down: number) => shown.kind === 'half' && shown.rows[down]![across] !== GONE
  const rows = state.rows.map((row, down) => !isBetween(from.down, to.down, down)
    ? row
    : [...row].map((square, across) => isBetween(from.across, to.across, across) && !isLocked(across, down) ? (isThere ? THERE : NOT_THERE) : square).join(''))
  return isSame(rows, state.rows) ? state : { ...state, rows, wrong: null }
}

export const shapeSkill: BenchSkill<ShapeState, ShapeMove> = {
  id: 'shape',

  begin: ({ part }) => {
    const drawing = part.shape === undefined ? undefined : drawings[part.shape]
    if (!drawing)
      throw new Error(`There is no drawing for ${part.id}`)
    return onTheMat(drawing)
  },

  move: (state, move) => {
    if (state.isSettled)
      return state
    const first = firstRows(state.drawing)
    switch (move.do) {
      case 'draw':
        return draw(state, move)
      case 'start-again':
        return isSame(state.rows, first) ? state : { ...state, rows: first, wrong: null }
      case 'hold-up': {
        const wrong = countWrong(state)
        return wrong === state.wrong ? state : { ...state, wrong }
      }
      case 'settle':
        // There has to be something of yours to print.
        return isSame(state.rows, first) ? state : { ...state, isSettled: true }
    }
  },

  result: state => state.isSettled ? howItFits(countWrong(state)) : null,
}
