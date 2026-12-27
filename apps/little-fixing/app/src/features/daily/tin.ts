import type { Puzzle, Work } from '@ld/little-fixing-core'
import type { TodaysPuzzle } from '@/features/bench/skill-page'
import { besideThePlate, onTheMat, onThePegs, puzzleFor, puzzleWords, withOneRight } from '@ld/little-fixing-core'

/**
 * What is in the tin just now: one puzzle, and what you have made of it so far. It is made once, because on an old phone that
 * takes a moment, and “Not now” leaves it as it was for as long as the game is open.
 */

let kept: { puzzle: Puzzle, work: Work } | null = null

function beginning(puzzle: Puzzle): Work {
  switch (puzzle.kind) {
    case 'plate': return besideThePlate(puzzle.packing)
    case 'gears': return onThePegs(puzzle.board)
    case 'drawing': return onTheMat(puzzle.drawing)
  }
}

/** Made already, so there is nothing to wait for. */
export const isOpen = (date: string): boolean => kept?.puzzle.date === date

/** The puzzle for a date, out of the tin. */
export function openTin(date: string): Puzzle | null {
  if (!isOpen(date)) {
    const puzzle = puzzleFor(date)
    kept = puzzle && { puzzle, work: beginning(puzzle) }
  }
  return kept?.puzzle ?? null
}

/** Done, so there is nothing of it to keep. */
export function putTheLidOn() {
  kept = null
}

/** It, for whichever page of the bench it is played on. */
export function forTheBench(puzzle: Puzzle, handIn: (work: Work) => void): TodaysPuzzle {
  const work = kept?.puzzle === puzzle ? kept.work : beginning(puzzle)
  return {
    ...puzzleWords[puzzle.kind],
    ...'pieces' in work ? { plate: work } : 'board' in work ? { gears: work } : { drawing: work },
    showOne: state => puzzle.kind === 'plate' ? withOneRight(state, puzzle.packing) : state,
    keep: (after) => {
      if (kept?.puzzle === puzzle)
        kept = { puzzle, work: after }
    },
    handIn,
  }
}
