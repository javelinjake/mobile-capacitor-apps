import type { Save } from '@ld/little-fixing-core'
import { capital, farPlace, farShort, farWords, findItem, firstMade, giftsCome, isOnItsWay, KEEPS, pounds, sendingWords, sentTo, village } from '@ld/little-fixing-core'

/** What Pat’s map says about one place. */

export const nameOnTheMap = (place: string): string => capital(farShort(place))

/** What they made first, as "They made …", once they have written. */
export function madeWords(save: Save, place: string): string | null {
  const news = firstMade(save, place)
  return news === 'hoped' || news === 'other' ? `They made ${farWords[place]!.made[news]}.` : null
}

/** Under its name on the list. */
export function howItIs(save: Save, place: string): string {
  if (isOnItsWay(save, place))
    return 'One’s on its way.'
  return madeWords(save, place) ?? `Hasn’t got one. ${pounds(farPlace(place)!.costs)}.`
}

/** What they say about having another. Nothing until they have had one. */
export function anotherWords(save: Save, place: string): string | null {
  const has = sentTo(save, place).length
  return has === 0 ? null : has < KEEPS ? sendingWords.another : sendingWords.handOn
}

/** Something small that came from there, once it has. */
export function giftWords(save: Save, place: string): string | null {
  const gift = farPlace(place)!.gift
  return gift && giftsCome(save).includes(gift) ? `They sent you something for your shelf: ${findItem(village, gift).name}.` : null
}
