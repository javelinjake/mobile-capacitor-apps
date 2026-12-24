import type { Point } from '../board/types'
import type { Mat } from '../mats/types'
import type { Hit, Match, Run, Scoring } from './types'
import { hitAt } from '../board/board'
import { matsAtWork, partsOf, product, sum } from '../mats/mats'
import { boardFor, landlordOf } from './match'

/** Reads the board, then lets the mats and the landlord change what was hit, in that order. */
function whatWasHit(run: Run, scoring: Scoring, spot: Point, mats: readonly Mat[]): Hit {
  const bed = hitAt(spot, scoring.board)
  let hit: Hit = { ...bed, ...spot, base: bed.number, points: 0 }
  for (const change of partsOf(mats, 'hit'))
    hit = { ...hit, ...change(hit, scoring) }
  return landlordOf(run)?.refuses?.(hit, scoring) ? { ...hit, times: 0 } : hit
}

/** Adds, then multiplies, then adds what patterns are worth, then rounds up. */
function pointsFor(hit: Hit, scoring: Scoring, mats: readonly Mat[]): number {
  if (hit.times === 0)
    return 0
  const added = hit.base * hit.times + sum(partsOf(mats, 'add').map(add => add(hit, scoring)))
  const multiplied = added * product(partsOf(mats, 'times').map(times => times(hit, scoring)))
  const hits = [...scoring.match.hits, hit]
  const points = multiplied + sum(partsOf(mats, 'bonus').map(bonus => bonus(hit, hits)))
  const roundTo = partsOf(mats, 'roundTo')[0] ?? 1
  return Math.ceil(points / roundTo) * roundTo
}

/** Whether this dart goes back in the hand instead of being used up. It can only come back once. */
function comesBack(hit: Hit, match: Match, mats: readonly Mat[]): 'free' | 'missed' | null {
  if (match.hits.length < sum(partsOf(mats, 'freeDarts')))
    return 'free'
  return hit.kind === 'miss' && match.cameBack < sum(partsOf(mats, 'missesThatComeBack')) ? 'missed' : null
}

/** The turn is thrown: extra for a good one, or, for a poor one, the darts and the score go back to where they were. */
function endTurn(match: Match, mats: readonly Mat[]): Match {
  const next = { ...match, inThisTurn: 0, turnScore: 0 }
  const limits = partsOf(mats, 'throwAgainUnder')
  const limit = limits[match.thrownAgain]
  if (limit !== undefined && match.turnScore < limit && match.score < match.target) {
    return {
      ...next,
      score: match.score - match.turnScore,
      dartsLeft: match.dartsLeft + match.inThisTurn,
      thrownAgain: match.thrownAgain + 1,
    }
  }
  return { ...next, score: match.score + sum(partsOf(mats, 'turn').map(extra => extra(match.turnScore))) }
}

function isOver(match: Match, mats: readonly Mat[]): Match['over'] {
  if (match.score >= match.target || partsOf(mats, 'wins').some(wins => wins(match.hits)))
    return 'won'
  return match.dartsLeft <= 0 ? 'lost' : null
}

/** What a dart at this spot does to the match. There is no luck in it: the same spot always scores the same. */
export function scoreDart(run: Run, match: Match, spot: Point): { match: Match, hit: Hit } {
  const mats = matsAtWork(run.mats)
  const scoring: Scoring = { board: boardFor(run, match.hits.length, mats), match }
  const read = whatWasHit(run, scoring, spot, mats)
  const hit: Hit = { ...read, points: pointsFor(read, scoring, mats) }
  const back = comesBack(hit, match, mats)
  const thrown: Match = {
    ...match,
    score: match.score + hit.points,
    dartsLeft: match.dartsLeft - (back ? 0 : 1),
    hits: [...match.hits, hit],
    inThisTurn: match.inThisTurn + 1,
    turnScore: match.turnScore + hit.points,
    cameBack: match.cameBack + (back === 'missed' ? 1 : 0),
  }
  const isTurnOver = thrown.inThisTurn === thrown.dartsInATurn || thrown.dartsLeft === 0
  const next = isTurnOver ? endTurn(thrown, mats) : thrown
  return { match: { ...next, over: isOver(next, mats) }, hit }
}
