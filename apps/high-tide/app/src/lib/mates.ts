import type { SentResult } from '@ld/high-tide-core'
import { addMate, checkResult, dailyRecordOf } from '@ld/high-tide-core'
import { today } from './clock'
import { game } from './save/game'

export type Added = 'added' | 'yours' | 'tomorrow' | 'broken'

/** Puts a mate's go in the table for its day, once this phone has played it for itself and seen what it really does. */
export function takeResult(result: SentResult | undefined): Added {
  if (!result)
    return 'broken'
  const { save } = game.getView()
  const { bestDigging, lostDigging } = dailyRecordOf(save, result.date)
  if (result.name === save.name && [bestDigging, lostDigging].includes(result.digging))
    return 'yours'
  const mate = checkResult(result)
  if (!mate)
    return 'broken'
  game.change(now => addMate(now, result.date, mate))
  return result.date > today() ? 'tomorrow' : 'added'
}

export function addedWords(added: Added, name = ''): string {
  if (added === 'added')
    return `${name}’s in the table.`
  if (added === 'yours')
    return 'That’s your own go.'
  return added === 'tomorrow' ? 'That one’s for tomorrow’s beach. It’ll be there when you are.' : 'There’s no result in that. Copy the whole message and try again.'
}
