import type { EconomyState } from './state'
import { ROOM_IDS } from './balance'
import { goldCount } from './career'
import { roomWon } from './perks'

/** Paints for the player's own car, with how many rooms have to be won for each. */
export const PAINTS = [
  { id: 'house', rooms: 0 },
  { id: 'amber', rooms: 1 },
  { id: 'sky', rooms: 2 },
  { id: 'rose', rooms: 3 },
  { id: 'leaf', rooms: 4 },
  { id: 'acid', rooms: 6 },
  { id: 'plum', rooms: 8 },
  { id: 'signal', rooms: 10 },
  { id: 'gold', rooms: 12 },
] as const

/** Body shapes for the player's own car, with how many gold medals each takes. Looks only: none is quicker. */
export const BODIES = [
  { id: 'racer', golds: 0 },
  { id: 'hatch', golds: 3 },
  { id: 'roadster', golds: 9 },
  { id: 'pickup', golds: 15 },
  { id: 'wedge', golds: 21 },
  { id: 'float', golds: 28 },
  { id: 'engine', golds: 36 },
] as const

export type PaintId = typeof PAINTS[number]['id']
export type BodyId = typeof BODIES[number]['id']

export function roomsWon(state: Pick<EconomyState, 'medals'>): number {
  return ROOM_IDS.filter(room => roomWon(state, room)).length
}

export interface Garage {
  paints: PaintId[]
  bodies: BodyId[]
  /** The next of each to win, or null when they are all won. */
  nextPaint: { id: PaintId, rooms: number } | null
  nextBody: { id: BodyId, golds: number } | null
}

/** What the player's medals have won for their car. */
export function garageOf(state: Pick<EconomyState, 'medals'>): Garage {
  const rooms = roomsWon(state)
  const golds = goldCount(state)
  return {
    paints: PAINTS.filter(paint => paint.rooms <= rooms).map(paint => paint.id),
    bodies: BODIES.filter(body => body.golds <= golds).map(body => body.id),
    nextPaint: PAINTS.find(paint => paint.rooms > rooms) ?? null,
    nextBody: BODIES.find(body => body.golds > golds) ?? null,
  }
}

/** The look a save asks for, or the first of each where it names something this build does not have. */
export function lookOf({ look }: Pick<EconomyState, 'look'>): { paint: PaintId, body: BodyId } {
  return {
    paint: PAINTS.find(paint => paint.id === look.paint)?.id ?? 'house',
    body: BODIES.find(body => body.id === look.body)?.id ?? 'racer',
  }
}

/** Changes how the player's own car looks. Only to something they have won. */
export function changeLook(state: EconomyState, look: { paint?: PaintId, body?: BodyId }): EconomyState {
  const garage = garageOf(state)
  const next = { ...lookOf(state), ...look }
  if (!garage.paints.includes(next.paint) || !garage.bodies.includes(next.body))
    return state
  return next.paint === state.look.paint && next.body === state.look.body ? state : { ...state, look: next }
}
