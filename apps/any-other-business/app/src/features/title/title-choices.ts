import type { Save } from '@ld/any-other-business-core'
import { canStand, isInTheChair, itemOf, monthName, monthOf } from '@ld/any-other-business-core'
import { possessive } from '@/lib/words'

/** What a button on the title screen does. */
export type TitleAction = 'carry-on' | 'new-term' | 'ballot' | 'see-ending'

export interface TitleChoice { action: TitleAction, words: string, small?: string }

/** Where the term was left: “March meeting, item 3”, “February’s minutes” or “February’s Echo”. */
function whereItWasLeft(save: Save): string {
  const { count, showing } = save.term!
  if (showing === 'motion')
    return `${monthName(monthOf(count))} meeting, item ${itemOf(count)}`
  const month = possessive(monthName(monthOf(count - 1)))
  return showing === 'minutes' ? `${month} minutes` : `${month} Echo`
}

/**
 * The one or two big buttons on the title screen, the yellow one first. In the middle of the free term there is only
 * “Carry on”: that term is the free one, however long it lasts. After it, the ballot paper is the main button until
 * somebody votes.
 */
export function titleChoices(save: Save): TitleChoice[] {
  if (isInTheChair(save)) {
    const carryOn: TitleChoice = { action: 'carry-on', words: 'Carry on', small: whereItWasLeft(save) }
    return save.bought ? [carryOn, { action: 'new-term', words: 'Start a new term' }] : [carryOn]
  }
  const main: TitleChoice = canStand(save)
    ? { action: 'new-term', words: 'Start a new term', small: save.freeTermUsed ? undefined : 'Your first one’s free' }
    : { action: 'ballot', words: 'Stand again', small: 'See the ballot paper' }
  return save.term ? [main, { action: 'see-ending', words: 'See how it ended' }] : [main]
}
