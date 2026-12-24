import type { FittedPart, PartId } from './parts'
import type { TourState } from './state'
import { DEFAULT_TOUR } from './config'
import { PART_IDS } from './parts'

interface WithTour { tour: TourState }

/** How many parts can be on the car at once in `house`. None before the tour. */
export function slotsIn(house: number): number {
  return DEFAULT_TOUR.parts.slots.filter(from => house >= from).length
}

/** The house the next slot comes in, or null when they are all open. */
export function nextSlotAt(house: number): number | null {
  return DEFAULT_TOUR.parts.slots.find(from => from > house) ?? null
}

export const MAX_PART_LEVEL = DEFAULT_TOUR.parts.prices.length + 1

/** Cogs for the level after `level`, or null at the top. */
export function partPrice(level: number): number | null {
  return DEFAULT_TOUR.parts.prices[level - 1] ?? null
}

/** The parts the player has, in the order they are won. */
export function partsOf({ tour }: WithTour): FittedPart[] {
  return PART_IDS.flatMap(id => tour.parts[id] ? [{ id, level: tour.parts[id] }] : [])
}

/** The parts on the car now. */
export function fittedParts({ tour }: WithTour): FittedPart[] {
  return tour.fitted.flatMap(id => tour.parts[id] ? [{ id, level: tour.parts[id] }] : [])
}

/**
 * Puts a part on the car, or takes it off. With every slot full it takes the place of the one that has been on longest.
 * Returns the same state for a part the player does not have.
 */
export function togglePart<T extends WithTour>(state: T, id: PartId): T {
  const { tour } = state
  const slots = slotsIn(tour.house)
  if (!tour.parts[id] || slots === 0)
    return state
  const fitted = tour.fitted.includes(id) ? tour.fitted.filter(each => each !== id) : [...tour.fitted, id].slice(-slots)
  return { ...state, tour: { ...tour, fitted } }
}

export type ImproveResult<T> = { ok: true, state: T, price: number } | { ok: false, reason: 'missing' | 'stale' | 'capped' | 'insufficient' }

/** Makes a part one level better for cogs. `fromLevel` is the level the player was shown. */
export function improvePart<T extends WithTour>(state: T, id: PartId, fromLevel: number): ImproveResult<T> {
  const { tour } = state
  const level = tour.parts[id]
  if (!level)
    return { ok: false, reason: 'missing' }
  if (level !== fromLevel)
    return { ok: false, reason: 'stale' }
  const price = partPrice(level)
  if (price === null)
    return { ok: false, reason: 'capped' }
  if (price > tour.cogs)
    return { ok: false, reason: 'insufficient' }
  return { ok: true, price, state: { ...state, tour: { ...tour, cogs: tour.cogs - price, parts: { ...tour.parts, [id]: level + 1 } } } }
}

/** Whether `parts` could be on this player's car: ones they have, no better than theirs, and no more than fit. */
export function canFit({ tour }: WithTour, parts: readonly FittedPart[]): boolean {
  return parts.length <= slotsIn(tour.house)
    && new Set(parts.map(part => part.id)).size === parts.length
    && parts.every(part => part.level >= 1 && part.level <= (tour.parts[part.id] ?? 0))
}
