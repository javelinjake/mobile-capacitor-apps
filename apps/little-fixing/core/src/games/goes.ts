import type { GameId, Save, Village } from '../rules/types'
import { isDone } from '../rules/items'
import { hasCracked } from '../rules/jobs'
import { CLAW, HOOK_A_DUCK } from './numbers'

/**
 * A go on one of the games: free, and one a day. It is kept on the save from the first try, so closing the page half way
 * through leaves you with the tries you had left, and never with new ones.
 */

/** What you mended to get each one going. */
export const OPENS_WITH = { 'hook-a-duck': 'hook-a-duck-rings', 'claw': 'claw-finger' } as const satisfies Record<GameId, string>
export const GAMES = Object.keys(OPENS_WITH) as GameId[]

export const TRIES: Record<GameId, number> = { 'hook-a-duck': HOOK_A_DUCK.tries, 'claw': CLAW.tries }

/** It is mended, and has not cracked since. One you are making a better part for goes on working until that is in. */
export function isWorking(village: Village, save: Save, game: GameId): boolean {
  return isDone(village, save, OPENS_WITH[game]) && !hasCracked(village, save, OPENS_WITH[game])
}

/** What today's go on it has come to so far, or null before you have had any of it. */
export function todaysGo(save: Save, game: GameId) {
  const go = save.goes[game]
  return go?.day === save.day ? go : null
}

/** How many tries are left in today's go. Never fewer than none, if a go ever comes to have fewer tries in it. */
export function triesLeft(village: Village, save: Save, game: GameId): number {
  const go = todaysGo(save, game)
  return !isWorking(village, save, game) || go?.won ? 0 : Math.max(0, TRIES[game] - (go?.tries ?? 0))
}

export const canPlay = (village: Village, save: Save, game: GameId): boolean => triesLeft(village, save, game) > 0

/** A try that came to nothing. After the last of them today's go is over. */
export function missed(village: Village, save: Save, game: GameId): Save {
  const left = triesLeft(village, save, game)
  if (left === 0)
    return save
  const tries = TRIES[game] - left + 1
  return { ...save, goes: { ...save.goes, [game]: { day: save.day, tries, ...(left === 1 ? { won: 'nothing' } : {}) } } }
}
