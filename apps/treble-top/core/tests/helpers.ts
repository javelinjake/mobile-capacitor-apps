import type { Point } from '../src/board/types'
import type { LandlordId } from '../src/landlords/types'
import type { MatId } from '../src/mats/types'
import type { Hit, Match, Run } from '../src/run/types'
import { spotOn } from '../src/board/board'
import { PUBS } from '../src/landlords/landlords'
import { newMatch } from '../src/run/match'
import { newRun } from '../src/run/run'
import { scoreDart } from '../src/run/score-dart'

/** The middle of each bed of the 20, for tests that throw at it. */
export const T20 = spotOn(20, 103)
export const D20 = spotOn(20, 166)
export const S20 = spotOn(20, 130)
export const BULL: Point = { x: 0, y: 0 }
export const OFF: Point = { x: 0, y: -250 }

/** A run in an ordinary match, with these mats already picked. */
export function runWith(...mats: MatId[]): Run {
  return { ...newRun(1), mats }
}

/** A run that has just reached this landlord. */
export function runAgainst(landlord: LandlordId, ...mats: MatId[]): Run {
  const pub = PUBS.findIndex(each => each.landlords.includes(landlord))
  const run = newRun(1)
  return { ...run, mats, match: pub * 3 + 2, landlords: run.landlords.map((each, place) => place === pub ? landlord : each) }
}

/** Throws at these spots, one after another, and says what each scored. */
export function throwAt(run: Run, spots: readonly Point[], from: Match = newMatch(run)): { match: Match, hits: Hit[], points: number[] } {
  let match = from
  const hits: Hit[] = []
  for (const spot of spots) {
    const thrown = scoreDart(run, match, spot)
    match = thrown.match
    hits.push(thrown.hit)
  }
  return { match, hits, points: hits.map(hit => hit.points) }
}
