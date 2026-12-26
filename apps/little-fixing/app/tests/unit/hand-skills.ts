import type { BenchResult, BenchStart } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import { isYours, LAYS, litSquares, NOT_THERE, rightLay, shapeSkill, waySkill } from '@ld/little-fixing-core'

/**
 * The three skills past the harbour, played with their own moves and handed in as their pages do. `turns` is how many
 * things have been done already, so that somebody careless is careless in a different way each time.
 */
type Play = (start: BenchStart, hand: Hand, turns: number) => BenchResult

/** Neat bends one and sees first. Careless puts it down any old way, and lazy the way it comes out of the box. */
const layIt: Play = (start, hand, turns) => {
  const inHand = waySkill.begin(start)
  const lay = hand === 'neat' ? rightLay(inHand.way) : hand === 'lazy' ? LAYS[0] : LAYS[turns % LAYS.length]!
  const down = waySkill.move(inHand, { do: 'lay', lay })
  return waySkill.result(waySkill.move(hand === 'neat' ? waySkill.move(down, { do: 'bend' }) : down, { do: 'settle' })) as BenchResult
}

/**
 * Neat fills in every square there ought to be. Careless misses a few, from none to four. Lazy puts one square in a corner
 * and calls it a part.
 */
const drawIt: Play = (start, hand, turns) => {
  const empty = shapeSkill.begin(start)
  const wanted = litSquares(empty, 'new')
  const corner = empty.rows.flatMap((row, down) => [...row].map((square, across) => ({ square, across, down }))).find(one => one.square === NOT_THERE && isYours(empty, one))!
  const squares = hand === 'lazy' ? [corner] : hand === 'neat' ? wanted : wanted.slice(turns % 5)
  const drawn = squares.reduce((state, square) => shapeSkill.move(state, { do: 'draw', from: square, to: square, isThere: true }), empty)
  return shapeSkill.result(shapeSkill.move(drawn, { do: 'settle' })) as BenchResult
}

export const PLAYS = { way: layIt, shape: drawIt } satisfies Record<string, Play>
