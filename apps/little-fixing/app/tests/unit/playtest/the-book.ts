import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { EVERYTHING, inTheBook, keepBookShells, plans, sleep, village } from '@ld/little-fixing-core'
import { FILLS_THE_BOOK, playThrough, roughWalks } from '@ld/little-fixing-core/simulate'
import { newGame } from '@/game/store'

/**
 * All of the book is two and a half years in the village, which is too long for a robot that walks. So the one that only
 * keeps the rules plays it, and these are the mornings after.
 */
const YEARS = 4 * 84
const BEDTIME = 22 * 60
/** Put up since the book was full: the last two on the board, taken down again. */
const SINCE = 2

function inBed(seed: number, save: Save, played: number): Kept {
  return { ...newGame(seed), save, played }
}

export function playTheBook(seed: number): Record<'all-of-it' | 'more-now', Kept> {
  const { save, seconds } = playThrough(village, roughWalks(village), FILLS_THE_BOOK[0]!, seed, YEARS)
  const allOfIt = sleep(village, { ...save, minute: BEDTIME })
  const heard = keepBookShells(village, { ...allOfIt, seen: [...allOfIt.seen, EVERYTHING], minute: BEDTIME })
  const newest: string[] = plans.slice(-SINCE).map(({ id }) => id)
  const before: Save = {
    ...heard,
    plans: Object.fromEntries(Object.entries(heard.plans).filter(([id]) => !newest.includes(id))),
    book: { ...heard.book, counted: inTheBook(village) - SINCE },
  }
  return { 'all-of-it': inBed(seed, allOfIt, seconds), 'more-now': inBed(seed, sleep(village, before), seconds) }
}
