import type { RoomId } from '@ld/little-fixing-core'
import type { RoomMonths } from '../things'

/** What one jug stands on: this far `up` something with its feet at `feet`. */
export interface Surface { x: number, feet: number, up: number }

/** What the year does to a village down the line, for its rooms and nobody else’s. Which room each is for is always said. */
export interface VillageMonths<Rooms extends RoomId = RoomId> {
  /** What each month brings, outdoors. Two things at least, in every month but May. */
  brings: Partial<Record<Rooms, RoomMonths>>
  /** One in every home and shop. */
  jugs: Partial<Record<Rooms, Surface>>
  /** Green, and only paint. */
  kept: Partial<Record<Rooms, readonly string[]>>
  /** Under something, or somebody, or painted flat on the front of something else. No snow lies on them. */
  sheltered: Partial<Record<Rooms, readonly string[]>>
}
