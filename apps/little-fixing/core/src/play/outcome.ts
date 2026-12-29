import type { Neighbour } from '../places/looking'
import type { RoomId, Standing } from '../places/types'
import type { PlanId } from '../rules/plan-list'
import type { ToLay } from '../rules/plates'
import type { MapSet } from '../rules/sets'
import type { Spread } from '../rules/spread'
import type { BenchId, Delivery, FinishId, PlaceId, PlasticId, Save, Seller, SkillId, VillageId } from '../rules/types'
import type { Line } from '../story/types'

/** Whatever ends with a scene over pictures. */
export type FinaleId = VillageId | 'other-light'

/** A page over the village. */
export type Page
  = | { kind: 'measure', part: string }
    /** `item` is what you came to print, when you chose it before you got here, and `plastic` what you chose to print it in. */
    /** `isAsItIs` once you have said that it need not go by the bench. */
    | { kind: 'printer', printer: string, bench?: BenchId, item?: string, plastic?: PlasticId, isAsItIs?: boolean }
    /** One small game at the bench. `at` is the printer it is about to go on, once you are at one, and `plastic` once you have said go. */
    /** `isShared` when it is going on a plate with other things, which starts it by itself. */
    | { kind: 'bench', part: string, skill: SkillId, at?: { printer: string, bench?: BenchId, plastic?: PlasticId, isShared?: boolean } }
    /** Laying out plates: what is left of a box, or something of your own in one plastic or one finish. `printer` is the one that is */
    /** waiting for it, and with none it is left ready. `spread` is how far you had got, when you have been to the bench since. */
    | { kind: 'plate', printer?: string, box?: string, start?: { plastic: PlasticId, finish?: FinishId, thing: ToLay }, spread?: Spread, isAsItIs?: boolean }
    | { kind: 'counter', seller: Seller }
    /** The same counter with whoever keeps it behind it: a word with them, or see what is for sale. */
    | { kind: 'served', seller: Seller }
    | { kind: 'place', place: PlaceId }
    | { kind: 'notebook', tab?: 'people' | 'days' | 'boxes' | 'map' }
    /** One place out of the notebook’s map: what there is to put right in it, and what you get. */
    | { kind: 'set', set: MapSet }
    /** A slip for Pat's van. */
    | { kind: 'ordering' }
    /** What was in the parcel you have just opened. */
    | { kind: 'parcel', parcel: Delivery }
    | { kind: 'pegboard' }
    /** What goes on the shelf in your bedroom, and in Pat’s window. */
    | { kind: 'home-shelf' }
    | { kind: 'pats-window' }
    /** The cards on the notice board. */
    | { kind: 'board' }
    /** Every drawing you have, and what you have made from them. */
    | { kind: 'drawings' }
    /** Something off the kerb, on the bench in your room. */
    | { kind: 'apart', thing: string }
    | { kind: 'bedtime' }
    | { kind: 'stall' }
    /** Dov’s belt, with the next ten bits from your bag on it. */
    | { kind: 'sorting' }
    /** The two games on the pier, once you have mended them. */
    | { kind: 'pond' }
    | { kind: 'claw' }
    | { kind: 'ticket' }
    | { kind: 'tram' }
    | { kind: 'railcar' }
    /** The last scene of a village down the line, with everything mended, or of a chapter with one of its own. */
    | { kind: 'finale', village: FinaleId }
    | { kind: 'ending' }
    /** Whatever is on the mat, and everything that ever was. */
    | { kind: 'letters' }
    /** The wall of your room, with a place on it for everywhere that writes to you. */
    | { kind: 'postcards' }
    /** The puzzle of the day. The page knows which day it is: nothing in here does. */
    | { kind: 'daily' }
    /** The light across the water, and the code wheel. */
    | { kind: 'light' }
    /** The board of village plans, and one of them, when that is what you came to see to. */
    | { kind: 'plans', plan?: PlanId }
    /** A patch to cover in one line, and an evening of guessing, from January to March. */
    | { kind: 'one-line', thing: string }
    | { kind: 'evening', thing: string }
    /** Pat’s map, and a printer for somewhere on it. */
    | { kind: 'far-map' }
    /** The chapters so far, out of the notebook. */
    | { kind: 'story' }
    /** Everything there is, added up, out of the notebook as well. */
    | { kind: 'book' }
    /** Somebody asking for something nobody needs, or the choice half way through it. */
    | { kind: 'quest', quest: string }
    /** Your part in a big day. `thing` is what you pressed A on, when it was not a word with whoever runs it. */
    | { kind: 'big-day', day: string, thing?: string }

/** What a press of A gives back. */
export interface Outcome {
  save: Save
  says: Line[]
  /** What the screen does next, once the words are over: sit on the bed, or open a page. */
  then?: 'sit' | Page
  /** You are taken over the water once the words are over, to this way in of the room you are in. */
  crosses?: string
  /** A part has just gone in: the squash, the dust and the click. */
  fitted?: string
  /** You are somewhere else by the end of it: a big day that walks from one place to another. */
  to?: Standing & { room: RoomId }
}

export const tell = (...words: string[]): Line[] => words.map(entry => ({ who: null, words: entry }))

/** Somebody who is not in the room cannot be heard, so a line of theirs goes to nobody rather than to an empty room. */
export function heard(says: Line[], people: readonly Neighbour[]): Line[] {
  return people.length === 0 ? says : says.filter(({ who }) => !who || people.some(person => person.who === who))
}

/** It happened, and nobody says a word about it. */
export const quietly = (save: Save): Outcome => ({ save, says: [] })
