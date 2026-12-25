import type { BenchId, Delivery, PlaceId, Save, Seller } from '../rules/types'
import type { Line } from '../story/types'

/** A page over the village. */
export type Page
  = | { kind: 'measure', part: string }
    /** `item` is what you came to print, when you chose it before you got here. */
    | { kind: 'printer', printer: string, bench?: BenchId, item?: string }
    | { kind: 'counter', seller: Seller }
    | { kind: 'place', place: PlaceId }
    | { kind: 'notebook', tab?: 'orders' }
    /** A slip for Pat's van. */
    | { kind: 'ordering' }
    /** What was in the parcel you have just opened. */
    | { kind: 'parcel', parcel: Delivery }
    | { kind: 'pegboard' }
    | { kind: 'bedtime' }
    | { kind: 'stall' }
    | { kind: 'ticket' }
    | { kind: 'tram' }
    | { kind: 'ending' }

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
