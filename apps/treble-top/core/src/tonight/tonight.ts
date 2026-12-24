import type { LandlordId } from '../landlords/types'
import type { Game } from '../run/game'
import type { RunRecord } from '../run/play-back'
import { addDays, isDayKey } from '@ld/utils/date/local-time'
import { hashSeed } from '@ld/utils/random/rng'
import { isOver, matchesWon, newGame } from '../run/game'
import { playBack } from '../run/play-back'
import { newRun } from '../run/run'

/**
 * Goes up whenever a change to a rule, a mat, a target or a landlord would score the same darts differently. The server
 * plays every run again before it goes on a table, so it has to be using the rules the run was played with.
 */
export const RULES = 1

/** The same for everybody on the same date, wherever they are. */
export const seedFor = (date: string) => hashSeed('tonight', date)

/** Every mat can turn up tonight, whoever is playing, or two phones would be offered different ones. */
export const newNight = (date: string): Game => newGame(seedFor(date), 'all')

export const landlordsOn = (date: string): readonly LandlordId[] => newRun(seedFor(date)).landlords

/** How a night went, as a table shows it. */
export interface NightResult {
  matchesWon: number
  dartsUsed: number
}

export const resultOf = (game: Game): NightResult => ({ matchesWon: matchesWon(game), dartsUsed: game.darts.length })

/** Plays a night again from its record. Null for one that is not finished, or could not have happened. */
export function checkNight(date: string, record: RunRecord): NightResult | null {
  const game = playBack(seedFor(date), 'all', record)
  return game && isOver(game) ? resultOf(game) : null
}

/** Whether it is this date anywhere in the world just now: a day either side of the server’s own. */
export function isTonightSomewhere(date: string, serverDate: string): boolean {
  return isDayKey(date) && date >= addDays(serverDate, -1) && date <= addDays(serverDate, 1)
}

/** The best first: more matches won, then fewer darts, then by name so the order never jumps about. */
export function compareNights(a: NightResult & { name: string }, b: NightResult & { name: string }): number {
  return b.matchesWon - a.matchesWon || a.dartsUsed - b.dartsUsed || a.name.localeCompare(b.name)
}
