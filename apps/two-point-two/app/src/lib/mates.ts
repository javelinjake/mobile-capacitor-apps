import type { SentResult } from '@ld/two-point-two-core'
import { addMate, checkResult, handsOf } from '@ld/two-point-two-core'
import { today } from './clock'
import { game } from './save/game'

export type Added = 'added' | 'known' | 'other-table' | 'yours' | 'tomorrow' | 'broken'

/** Puts a mate's go in the table for its day, once it is known to be possible. */
export function takeResult(result: SentResult | undefined): Added {
  const mate = result && checkResult(result)
  if (!result || !mate)
    return 'broken'
  const { save } = game.getView()
  if (mate.name === save.name && save.dailies[result.date])
    return 'yours'
  const isKnown = save.mates[result.date]?.some(({ name, hands }) => name === mate.name && hands === mate.hands)
  if (isKnown)
    return 'known'
  game.change(now => addMate(now, result.date, mate))
  if (result.date > today())
    return 'tomorrow'
  return mate.hands === (save.dailies[result.date]?.hands ?? handsOf(save)) ? 'added' : 'other-table'
}

const WORDS: Record<Exclude<Added, 'added' | 'known'>, string> = {
  'other-table': 'That one goes in the other table: they played it the other way.',
  'yours': 'That’s your own go.',
  'tomorrow': 'That one’s for tomorrow’s stop. It’ll be there when you are.',
  'broken': 'There’s no time in that. Copy the whole message and try again.',
}

export function addedWords(added: Added, name = ''): string {
  if (added === 'added')
    return `${name}’s in the table.`
  return added === 'known' ? `${name}’s in there already. It’s one go each.` : WORDS[added]
}
