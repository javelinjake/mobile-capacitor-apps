import type { Board, Point } from '../board/types'
import type { Flick } from '../throw/types'
import type { Match, Run } from './types'
import { NUMBERS, spotOn } from '../board/board'
import { matsAtWork, partsOf, product } from '../mats/mats'
import { land, toTheHundredth } from '../throw/land'
import { boardFor, landlordOf } from './match'
import { scoreDart } from './score-dart'

/** The middle of every bed on a board: 20 trebles, doubles and singles, and the bull. */
export function spotsOn(board: Board): Point[] {
  const outs = [(board.trebleFrom + board.trebleTo) / 2, (board.doubleFrom + board.edge) / 2, (board.trebleTo + board.doubleFrom) / 2]
  return [{ x: 0, y: 0 }, ...NUMBERS.flatMap(number => outs.map(out => spotOn(number, out, board)))]
}

/** Where a throw in this match ends up, once the mats that steady it and pull it have done their work. */
export function whereItLands(run: Run, match: Match, aim: Point, flick: Flick, random: () => number): Point {
  const mats = matsAtWork(run.mats)
  const landed = land(aim, flick, random, {
    wander: product(partsOf(mats, 'wander')) * (landlordOf(run)?.dark ?? 1),
    side: product(partsOf(mats, 'side')),
    up: product(partsOf(mats, 'up')),
  })
  const last = match.hits.at(-1)
  const pulled = last
    ? partsOf(mats, 'pull').reduce((spot, pull) => ({ x: spot.x + (last.x - spot.x) * pull, y: spot.y + (last.y - spot.y) * pull }), landed)
    : landed
  return toTheHundredth(pulled)
}

/** Whether the next dart could win it, if it lands in the best place there is: when the pub goes quiet. */
export function canWinWithOneDart(run: Run, match: Match): boolean {
  if (match.over)
    return false
  return spotsOn(boardFor(run, match.hits.length)).some(spot => scoreDart(run, match, spot).match.over === 'won')
}
