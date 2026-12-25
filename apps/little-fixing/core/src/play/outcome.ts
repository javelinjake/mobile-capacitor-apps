import type { Neighbour } from '../places/looking'
import type { BenchId, PlaceId, Save, Seller } from '../rules/types'
import type { Line } from '../story/types'

/** A page over the village. */
export type Page
  = | { kind: 'measure', part: string }
    /** `item` is what you came to print, when you chose it before you got here. */
    | { kind: 'printer', printer: string, bench?: BenchId, item?: string }
    | { kind: 'counter', seller: Seller }
    | { kind: 'place', place: PlaceId }
    | { kind: 'notebook' }
    | { kind: 'pegboard' }
    | { kind: 'bedtime' }
    | { kind: 'stall' }
    | { kind: 'ticket' }
    | { kind: 'tram' }
    | { kind: 'ending' }
    /** Somebody asking for something nobody needs, or the choice half way through it. */
    | { kind: 'quest', quest: string }

/** What a press of A gives back. */
export interface Outcome {
  save: Save
  says: Line[]
  /** What the screen does next, once the words are over: sit on the bed, or open a page. */
  then?: 'sit' | Page
  /** A part has just gone in: the squash, the dust and the click. */
  fitted?: string
}

export const tell = (...words: string[]): Line[] => words.map(entry => ({ who: null, words: entry }))

/** Somebody who is not in the room cannot be heard, so a line of theirs goes to nobody rather than to an empty room. */
export function heard(says: Line[], people: readonly Neighbour[]): Line[] {
  return people.length === 0 ? says : says.filter(({ who }) => !who || people.some(person => person.who === who))
}
