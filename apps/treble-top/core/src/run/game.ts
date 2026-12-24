import type { Point } from '../board/types'
import type { LandlordId, PubId } from '../landlords/types'
import type { MatId } from '../mats/types'
import type { Shelf } from './run'
import type { Hit, Match, Run } from './types'
import { RUN } from '../numbers'
import { isLandlordMatch, landlordOf, MATCHES_IN_A_RUN, matchInPub, newMatch, pubOf } from './match'
import { afterWinning, hasALifeLeft, newRun, offerFor } from './run'
import { scoreDart } from './score-dart'

/**
 * What the player is being asked to do. `meeting`: a landlord is telling them the house rule. `lockedIn`: they lost, but
 * Lock-in lets them play that match again.
 */
export type Stage = 'meeting' | 'throwing' | 'picking' | 'lockedIn' | 'lost' | 'won'

/**
 * A run being played, all of it: written down after every dart, so a phone call or a flat battery never costs anyone a
 * run. After a match is over it stays here, with its last darts in the board, until the player has picked a mat.
 */
export interface Game {
  run: Run
  match: Match
  stage: Stage
  shelf: Shelf
  /** The mats to pick from, while picking. */
  offer: readonly MatId[]
  /** Where every dart landed. With the mats picked, it is enough to play the whole run again and get the same answer. */
  darts: readonly Point[]
  /** Pubs won without a dart missing the board, and whether one has in this pub. */
  cleanPubs: readonly PubId[]
  hasMissed: boolean
  /** In the whole run, not only this match. */
  trebleTwenties: number
}

export function newGame(seed: number, shelf: Shelf): Game {
  const run = newRun(seed)
  return { run, match: newMatch(run), stage: 'throwing', shelf, offer: [], darts: [], cleanPubs: [], hasMissed: false, trebleTwenties: 0 }
}

export const isOver = (game: Game) => game.stage === 'lost' || game.stage === 'won'

export const matchesWon = (game: Game) => game.run.match + (game.match.over === 'won' ? 1 : 0)

/** The pub is won, whoever is at the oche: note it if nobody hit the wall. */
function pubsWonClean(game: Game, hasMissed: boolean): readonly PubId[] {
  const { match } = game.run
  return isLandlordMatch(match) && !hasMissed ? [...game.cleanPubs, pubOf(match).id] : game.cleanPubs
}

function afterTheMatch(game: Game): Game {
  const { run, match, shelf, hasMissed } = game
  if (match.over === 'lost')
    return { ...game, stage: hasALifeLeft(run) ? 'lockedIn' : 'lost' }
  const cleanPubs = pubsWonClean(game, hasMissed)
  if (run.match + 1 >= MATCHES_IN_A_RUN)
    return { ...game, cleanPubs, stage: 'won' }
  return { ...game, cleanPubs, stage: 'picking', offer: offerFor(afterWinning(run, match), shelf) }
}

/** A dart lands here. Null when nobody is throwing. */
export function throwInto(game: Game, spot: Point): { game: Game, hit: Hit } | null {
  if (game.stage !== 'throwing')
    return null
  const { match, hit } = scoreDart(game.run, game.match, spot)
  const next: Game = {
    ...game,
    match,
    darts: [...game.darts, { x: spot.x, y: spot.y }],
    hasMissed: game.hasMissed || hit.kind === 'miss',
    trebleTwenties: game.trebleTwenties + (hit.kind === 'treble' && hit.number === 20 ? 1 : 0),
  }
  return { game: match.over ? afterTheMatch(next) : next, hit }
}

/** Takes a mat and goes on to the next match. The same game back if it was not one of those offered. */
export function pickMat(game: Game, id: MatId): Game {
  if (game.stage !== 'picking' || !game.offer.includes(id))
    return game
  const won = afterWinning(game.run, game.match)
  const run: Run = { ...won, mats: [...won.mats, id] }
  return {
    ...game,
    run,
    match: newMatch(run),
    stage: landlordOf(run) ? 'meeting' : 'throwing',
    offer: [],
    hasMissed: matchInPub(run.match) === 0 ? false : game.hasMissed,
  }
}

/** Steps up to the oche: after meeting a landlord, or to play a lost match again with Lock-in. */
export function stepUp(game: Game): Game {
  if (game.stage === 'meeting')
    return { ...game, stage: 'throwing' }
  if (game.stage !== 'lockedIn')
    return game
  const run = { ...game.run, livesUsed: game.run.livesUsed + 1 }
  return { ...game, run, match: newMatch(run), stage: 'throwing' }
}

/** Waiting at the door of a pub that has not been paid for, which is the last one. */
export const isAtTheDoor = (game: Game) => game.shelf === 'free' && !isOver(game) && !pubOf(game.run.match).free

/** The game has been bought: the run carries on, and every mat can turn up from here. */
export function openTheDoor(game: Game): Game {
  return game.shelf === 'all' ? game : { ...game, shelf: 'all' }
}

/** The landlords beaten in this run, in order. */
export function landlordsBeaten(game: Game): LandlordId[] {
  return game.run.landlords.slice(0, Math.floor(matchesWon(game) / RUN.matchesInAPub))
}
