import type { Board } from '../board/types'
import type { Landlord } from '../landlords/types'
import type { Mat } from '../mats/types'
import type { Match, Run } from './types'
import { PLAIN_BOARD } from '../board/board'
import { landlordById, PUBS } from '../landlords/landlords'
import { matsAtWork, partsOf, product, sum } from '../mats/mats'
import { RUN } from '../numbers'

export const MATCHES_IN_A_RUN = RUN.targets.length

export const pubOf = (match: number) => PUBS[Math.min(PUBS.length - 1, Math.floor(match / RUN.matchesInAPub))]!
export const matchInPub = (match: number) => match % RUN.matchesInAPub
export const isLandlordMatch = (match: number) => matchInPub(match) === RUN.matchesInAPub - 1

/** Who is standing at the oche for this match, or null for an ordinary one. */
export function landlordOf(run: Run, match = run.match): Landlord | null {
  return isLandlordMatch(match) && match < MATCHES_IN_A_RUN
    ? landlordById(run.landlords[Math.floor(match / RUN.matchesInAPub)]!)
    : null
}

export function targetOf(run: Run, match = run.match): number {
  const ease = landlordOf(run, match)?.ease ?? 1
  const mats = product(partsOf(matsAtWork(run.mats), 'target'))
  return Math.round(RUN.targets[match]! * ease * mats / RUN.targetsRoundTo) * RUN.targetsRoundTo
}

export function dartsFor(run: Run, match = run.match): number {
  const inATurn = landlordOf(run, match)?.dartsInATurn ?? RUN.dartsInATurn
  return inATurn * RUN.turnsInAMatch + sum(partsOf(matsAtWork(run.mats), 'darts'))
}

export function newMatch(run: Run): Match {
  const target = targetOf(run)
  return {
    target,
    // Never enough to win before a dart is thrown.
    score: Math.min(run.slate, target - 1),
    dartsLeft: dartsFor(run),
    dartsInATurn: landlordOf(run)?.dartsInATurn ?? RUN.dartsInATurn,
    hits: [],
    inThisTurn: 0,
    turnScore: 0,
    cameBack: 0,
    thrownAgain: 0,
    over: null,
  }
}

/** The board as the mats have made it, turned as far as the landlord has turned it. */
export function boardFor(run: Run, thrown: number, mats: readonly Mat[] = matsAtWork(run.mats)): Board {
  const board = partsOf(mats, 'board').reduce((board, change) => change(board), PLAIN_BOARD)
  return { ...board, turned: (landlordOf(run)?.turns ?? 0) * thrown }
}

/** The darts to show in the board: this turn’s, or the last turn’s until another is thrown. */
export function dartsInTheBoard(match: Match): Match['hits'] {
  return match.hits.slice(-(match.inThisTurn || match.dartsInATurn))
}
