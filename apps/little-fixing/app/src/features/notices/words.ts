import type { Card, Save } from '@ld/little-fixing-core'
import { endingOf, lookOfCard, nameOfCard, pounds, readyFor, village } from '@ld/little-fixing-core'

/** What the cards on the notice board say. */

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five']

export interface CardWords {
  /** "Three of these: egg cup, in silk." */
  asks: string
  says: string
  from: string
  /** How many are in the box, when it is not enough. Null once there are. */
  has: string | null
}

export function cardWords(save: Save, card: Card): CardWords {
  const look = lookOfCard(village, card)
  const ready = readyFor(save, card)
  return {
    asks: `${nameOfCard(village, card)}${look ? ` in ${look}` : ''}. ${NUMBERS[card.count]}, please.`,
    says: endingOf(card),
    from: `${card.who}, ${pounds(card.pays)}`,
    has: ready >= card.count ? null : ready === 0 ? 'None in your box' : `${NUMBERS[ready]} in your box`,
  }
}

/** How many of something are in the box, in whatever they are made of. */
export function inYourBox(save: Save, item: string): string {
  const ready = readyFor(save, { item })
  return `${ready || 'None'} in your box`
}
