import type { EconomyState } from './state'
import { ROOM_IDS } from './balance'
import { goldCount } from './career'
import { roomWon } from './perks'
import { housesWon } from './tour/move'

/** What a look is won with: rooms of the season, gold medals anywhere, or houses on tour. */
export type LookGoal = 'rooms' | 'golds' | 'houses'

/** Paints for the player's own car, with how many rooms, then how many houses on tour, have to be won for each. */
export const PAINTS = [
  { id: 'house', by: 'rooms', count: 0 },
  { id: 'amber', by: 'rooms', count: 1 },
  { id: 'sky', by: 'rooms', count: 2 },
  { id: 'rose', by: 'rooms', count: 3 },
  { id: 'leaf', by: 'rooms', count: 4 },
  { id: 'acid', by: 'rooms', count: 6 },
  { id: 'plum', by: 'rooms', count: 8 },
  { id: 'signal', by: 'rooms', count: 10 },
  { id: 'gold', by: 'rooms', count: 12 },
  { id: 'mint', by: 'houses', count: 1 },
  { id: 'coral', by: 'houses', count: 3 },
  { id: 'navy', by: 'houses', count: 5 },
  { id: 'lemon', by: 'houses', count: 8 },
  { id: 'cherry', by: 'houses', count: 10 },
  { id: 'teal', by: 'houses', count: 14 },
  { id: 'lilac', by: 'houses', count: 16 },
  { id: 'copper', by: 'houses', count: 20 },
  { id: 'snow', by: 'houses', count: 22 },
  { id: 'midnight', by: 'houses', count: 27 },
  { id: 'silver', by: 'houses', count: 30 },
  { id: 'champion', by: 'houses', count: 34 },
] as const satisfies readonly { id: string, by: LookGoal, count: number }[]

/** Body shapes for the player's own car, with how many gold medals or houses each takes. Looks only: none is quicker. */
export const BODIES = [
  { id: 'racer', by: 'golds', count: 0 },
  { id: 'hatch', by: 'golds', count: 3 },
  { id: 'roadster', by: 'golds', count: 9 },
  { id: 'pickup', by: 'golds', count: 15 },
  { id: 'wedge', by: 'golds', count: 21 },
  { id: 'float', by: 'golds', count: 28 },
  { id: 'engine', by: 'golds', count: 36 },
  { id: 'camper', by: 'houses', count: 2 },
  { id: 'bus', by: 'houses', count: 6 },
  { id: 'dragster', by: 'houses', count: 12 },
  { id: 'bubble', by: 'houses', count: 18 },
  { id: 'rocket', by: 'houses', count: 24 },
  { id: 'cup', by: 'houses', count: 36 },
] as const satisfies readonly { id: string, by: LookGoal, count: number }[]

export type PaintId = typeof PAINTS[number]['id']
export type BodyId = typeof BODIES[number]['id']

type Winning = Pick<EconomyState, 'medals' | 'tour'>

export function roomsWon(state: Pick<EconomyState, 'medals'>): number {
  return ROOM_IDS.filter(room => roomWon(state, room)).length
}

/** How far the player is with each kind of goal. */
export function lookProgress(state: Winning): Record<LookGoal, number> {
  return { rooms: roomsWon(state), golds: goldCount(state), houses: housesWon(state) }
}

export interface NextLook<Id> {
  id: Id
  by: LookGoal
  count: number
}

export interface Garage {
  paints: PaintId[]
  bodies: BodyId[]
  /** The next of each to win, or null when they are all won. */
  nextPaint: NextLook<PaintId> | null
  nextBody: NextLook<BodyId> | null
}

/** What the player's medals and houses have won for their car. */
export function garageOf(state: Winning): Garage {
  const progress = lookProgress(state)
  const won = ({ by, count }: { by: LookGoal, count: number }) => progress[by] >= count
  return {
    paints: PAINTS.filter(won).map(paint => paint.id),
    bodies: BODIES.filter(won).map(body => body.id),
    nextPaint: PAINTS.find(paint => !won(paint)) ?? null,
    nextBody: BODIES.find(body => !won(body)) ?? null,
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
