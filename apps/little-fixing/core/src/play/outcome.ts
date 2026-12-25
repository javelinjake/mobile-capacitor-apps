import type { BenchId, PlaceId, Save, Seller, VillageId } from '../rules/types'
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
    | { kind: 'railcar' }
    /** A village down the line, with everything mended. */
    | { kind: 'finale', village: VillageId }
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
