import type { PlaceId, Save, Village, WhyNotBuy } from '@ld/little-fixing-core'
import { pounds, WHY_NOT_BUY_WORDS } from '@ld/little-fixing-core'

/** The words for somewhere bigger to work. */

interface PlaceWords {
  /** In the middle of a sentence: "Buy the garage?" */
  name: string
  what: string
  /** What you can do there that you cannot do where you are. */
  gives?: string
}

export const PLACE_WORDS: Record<PlaceId, PlaceWords> = {
  'box-room': { name: 'your room', what: 'It’s the smallest room in the house, and most of it is printer.' },
  'garage': {
    name: 'the garage',
    what: 'It’s on the end of the house, with nothing in it.',
    gives: 'A large printer would go in.',
  },
  'shop': {
    name: 'the shop',
    what: 'It’s on the high street, with a big window and nobody in it.',
    gives: 'Somebody could mind the printers while you’re out.',
  },
  'works-1': { name: 'bay one', what: 'The first bay of Unit 4. It’s a big room to be quiet in.' },
  'works-2': {
    name: 'bay two',
    what: 'The next one along. You could park the tram in it.',
    gives: 'Enough floor for something very big.',
  },
  'works-3': { name: 'bay three', what: 'The last one. Nobody needs three.' },
}

export const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

const place = (village: Village, id: PlaceId) => village.places.find(candidate => candidate.id === id)!

/** "Room for 4 printers, not 2." */
export function roomWords(village: Village, save: Save, id: PlaceId): string {
  return `Room for ${place(village, id).printers} printers, not ${place(village, save.place).printers}.`
}

/** What is in the way besides the money, and what to do about it. */
export function whyNotPlaceWords(village: Village, save: Save, id: PlaceId, reason: Exclude<WhyNotBuy, 'money'>): string {
  if (reason === 'got-it')
    return save.place === id ? 'It’s yours. You work here.' : 'It’s yours. You’ve got somewhere bigger now.'
  if (reason !== 'not-next')
    return WHY_NOT_BUY_WORDS[reason]
  // The rule’s own words, with the one that does come next in them.
  const next = village.places[village.places.findIndex(candidate => candidate.id === save.place) + 1]!
  return `You’d rattle about in there. ${capital(PLACE_WORDS[next.id].name)} comes first, for ${pounds(next.costs)}.`
}
