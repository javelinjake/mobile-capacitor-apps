import type { Save } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { readLetter, unread } from '../rules/letters'

/** The mat inside the front door. One page reads any letter there is, whoever it is from. */

export const matLabel = (save: Save): string => unread(save).length > 0 ? 'Read the letter' : 'Look at your letters'

export const atTheMat = (save: Save): Outcome => ({ save, says: [], then: { kind: 'letters' } })

/** You have read it, and it goes on the pile with the rest. */
export const letterRead = (save: Save, id: string): Outcome => ({ save: readLetter(save, id), says: [] })

/** For the line at the bottom. */
export function letterWaiting(save: Save): Next | null {
  const waiting = unread(save).length
  return waiting === 0 ? null : { words: waiting === 1 ? 'There’s a letter on the mat' : 'There are two letters on the mat', to: { room: 'kitchen', thing: 'mat' } }
}
