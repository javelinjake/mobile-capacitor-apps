import type { RumourId } from './rumours'

export interface Place {
  name: string
  /** How many people the queue has when it gets here. */
  people: number
  /** The same, in words. */
  peopleInWords: string
  rumour?: RumourId
  /** The title of While you were away, when the queue has stopped just short of here. */
  reached: string
}

/** Where the queue goes, in order. */
export const PLACES = [
  { name: 'Outside the door', people: 3, peopleInWords: '3 people', reached: '' },
  { name: 'Round the corner', people: 40, peopleInWords: '40 people', rumour: 'bus', reached: 'They’ve reached the corner' },
  { name: 'Out of the high street', people: 600, peopleInWords: '600 people', rumour: 'cheese', reached: 'They’ve reached the high street' },
  { name: 'Along the bypass', people: 9_000, peopleInWords: '9,000 people', rumour: 'free', reached: 'They’ve reached the bypass' },
  { name: 'To the coast', people: 160_000, peopleInWords: '160,000 people', rumour: 'closing', reached: 'They’ve reached the beach' },
  { name: 'Across the Channel', people: 3_200_000, peopleInWords: '3.2 million people', rumour: 'somewhere-else', reached: 'They’ve reached the ferry' },
  { name: 'All the way round', people: 70_000_000, peopleInWords: '70 million people', reached: 'They’ve reached the front' },
] as const satisfies readonly Place[]

export const LAST_PLACE = PLACES.length - 1

/** A place by its number, 0 to 6. */
export function placeAt(place: number): Place {
  return PLACES[Math.max(0, Math.min(LAST_PLACE, place))]!
}
