import type { Neighbour } from '../places/looking'
import type { RoomId, Standing } from '../places/types'
import type { BenchId, Delivery, PlaceId, PlasticId, Save, Seller, SkillId, VillageId } from '../rules/types'
import type { Line } from '../story/types'

/** A page over the village. */
export type Page
  = | { kind: 'measure', part: string }
    /** `item` is what you came to print, when you chose it before you got here, and `plastic` what you chose to print it in. */
    /** `isAsItIs` once you have said that it need not go by the bench. */
    | { kind: 'printer', printer: string, bench?: BenchId, item?: string, plastic?: PlasticId, isAsItIs?: boolean }
    /** One small game at the bench. `at` is the printer it is about to go on, once you are at one, and `plastic` once you have said go. */
    | { kind: 'bench', part: string, skill: SkillId, at?: { printer: string, bench?: BenchId, plastic?: PlasticId } }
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
    | { kind: 'railcar' }
    /** A village down the line, with everything mended. */
    | { kind: 'finale', village: VillageId }
    | { kind: 'ending' }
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
