import type { SealedDay } from '../day/sealed'
import type { Move, Sale } from '../day/types'
import type { PersonId } from '../people/types'
import { addDays, isDayKey } from '@ld/utils/date/local-time'
import { hashSeed } from '@ld/utils/random/rng'
import { openStall } from '../day/new-day'
import { play } from '../day/play'
import { seal, unseal } from '../day/sealed'
import { hallAfter, JOBS } from '../goods/jobs'
import { FAIR } from '../numbers'
import { PEOPLE } from '../people/people'
import { favouredOn, isSunday } from './theme'

/**
 * Goes up whenever a change to a rule, a price or a person would give the same moves different takings. The server plays
 * every Sunday again before it goes on a table, so it has to be using the rules it was played with.
 */
export const RULES = 1

/** An empty stall in the finished hall, the same for everybody. The date is all that makes one Sunday unlike another. */
export function startFair(date: string): SealedDay {
  return seal(openStall({
    number: FAIR.likeDay,
    seed: hashSeed('sunday fair', date),
    hall: hallAfter(JOBS.length),
    known: PEOPLE,
    favoured: favouredOn(date),
  }))
}

/** Plays a Sunday from what was done. Null if any of it could not have happened. */
export function playFair(date: string, moves: readonly Move[]): SealedDay | null {
  let day = unseal(startFair(date))
  for (const move of moves) {
    const after = play(day, move)
    if (after.happened.kind === 'nothing')
      return null
    day = after.day
  }
  return seal(day)
}

/** How a Sunday went, as a table shows it. */
export interface FairResult {
  takings: number
  sold: number
  walked: number
  /** The best price against what the thing usually goes for. */
  best: { who: PersonId, price: number } | null
  tookEveryFirstOffer: boolean
}

export const bestSale = (sales: readonly Sale[]): Sale | null => sales.reduce<Sale | null>((best, sale) => !best || sale.price / sale.usual > best.price / best.usual ? sale : best, null)

export function resultOf(sealed: SealedDay): FairResult {
  const { takings, sold, walked } = unseal(sealed)
  const best = bestSale(sold)
  return {
    takings,
    sold: sold.length,
    walked,
    best: best && { who: best.who, price: best.price },
    tookEveryFirstOffer: sold.length > 0 && sold.every(sale => sale.isFirstOffer),
  }
}

/** Whether it is this Sunday anywhere in the world just now: up to a day either side of the server’s own date. */
export function isOnSomewhere(date: string, serverDate: string): boolean {
  return isDayKey(date) && isSunday(date) && date >= addDays(serverDate, -1) && date <= addDays(serverDate, 1)
}

/** The best takings first, then whoever lost fewer people, then by name, so the order never jumps about. */
export function compareFairs(a: FairResult & { name: string }, b: FairResult & { name: string }): number {
  return b.takings - a.takings || a.walked - b.walked || a.name.localeCompare(b.name)
}
