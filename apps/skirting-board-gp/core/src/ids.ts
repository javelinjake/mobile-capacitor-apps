import { z } from 'zod'

/** The four circuits of the first room, which grow into one another. Each has a route in `track/house.ts`. */
export const HOUSE_LAYOUT_IDS = ['bedroom', 'flyover', 'desk', 'hallway'] as const
export type HouseLayoutId = typeof HOUSE_LAYOUT_IDS[number]

/** The rooms after it, one circuit each. Each has a route in `track/rooms.ts`. */
export const VENUE_LAYOUT_IDS = ['landing', 'study', 'kitchen', 'lounge', 'hall', 'garage', 'garden', 'loft', 'conservatory', 'club', 'cup'] as const
export type VenueLayoutId = typeof VENUE_LAYOUT_IDS[number]

/** Rooms only met on tour, one circuit each. Each has a route in `track/tour-rooms.ts`. */
export const TOUR_LAYOUT_IDS = ['bathroom', 'playroom', 'cellar', 'utility', 'shed', 'terrace'] as const
export type TourLayoutId = typeof TOUR_LAYOUT_IDS[number]

/** Every circuit this build draws: the first house's in the order they are built, then the tour's. */
export const LAYOUT_IDS = [...HOUSE_LAYOUT_IDS, ...VENUE_LAYOUT_IDS, ...TOUR_LAYOUT_IDS] as const
export type LayoutId = typeof LAYOUT_IDS[number]

/** The twelve rooms of the season, in order. The first has four circuits, every other one has its own. */
export const ROOM_IDS = ['bedroom', ...VENUE_LAYOUT_IDS] as const
export type SeasonRoomId = typeof ROOM_IDS[number]

/** Every room there is: the season's, then the ones only met on tour. */
export const ALL_ROOM_IDS = [...ROOM_IDS, ...TOUR_LAYOUT_IDS] as const
export type RoomId = typeof ALL_ROOM_IDS[number]

/** The room a circuit is in. */
export function roomOf(layout: LayoutId): RoomId {
  return (HOUSE_LAYOUT_IDS as readonly LayoutId[]).includes(layout) ? 'bedroom' : layout as Exclude<LayoutId, HouseLayoutId>
}

/** A room of the season has three races, numbered in the order they are met. The first is the one that opens the next room. */
export type SeasonRaceId = `${SeasonRoomId}-${1 | 2 | 3}`
/** A race on tour: the number of the house, then of the race in it, both from 1. */
export type TourRaceId = `tour-${number}-${number}`
export type RaceId = SeasonRaceId | TourRaceId

const seasonRaceId = z.templateLiteral([z.enum(ROOM_IDS), '-', z.literal([1, 2, 3])])
const tourRaceId = z.templateLiteral(['tour-', z.number().int().positive(), '-', z.number().int().positive()])
export const raceIdSchema: z.ZodType<RaceId> = z.union([seasonRaceId, tourRaceId])

export function isTourRace(id: string): id is TourRaceId {
  return id.startsWith('tour-')
}

/** The house a race on tour is in, or 0 for a race of the season. */
export function houseOfRace(id: RaceId): number {
  return isTourRace(id) ? Number(id.split('-')[1]) : 0
}
