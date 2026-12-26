import type { ToLay } from '../rules/plates'
import type { Spread } from '../rules/spread'
import type { BenchId, Delivery, PlaceId, PlasticId, Save, Seller, SkillId } from '../rules/types'
import type { Line } from '../story/types'

/** A page over the village. */
export type Page
  = | { kind: 'measure', part: string }
    /** `item` is what you came to print, when you chose it before you got here, and `plastic` what you chose to print it in. */
    /** `isAsItIs` once you have said that it need not go by the bench. */
    | { kind: 'printer', printer: string, bench?: BenchId, item?: string, plastic?: PlasticId, isAsItIs?: boolean }
    /** One small game at the bench. `at` is the printer it is about to go on, once you are at one, and `plastic` once you have said go. */
    /** `isShared` when it is going on a plate with other things, which starts it by itself. */
    | { kind: 'bench', part: string, skill: SkillId, at?: { printer: string, bench?: BenchId, plastic?: PlasticId, isShared?: boolean } }
    /** Laying out plates: what is left of a box, or something of your own in one plastic. `printer` is the one that is waiting */
    /** for it, and with none it is left ready. `spread` is how far you had got, when you have been to the bench since. */
    | { kind: 'plate', printer?: string, box?: string, start?: { plastic: PlasticId, thing: ToLay }, spread?: Spread }
    | { kind: 'counter', seller: Seller }
    | { kind: 'place', place: PlaceId }
    | { kind: 'notebook', tab?: 'boxes' }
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
