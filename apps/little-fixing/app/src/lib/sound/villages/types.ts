import type { RoomId, VillagePerson } from '@ld/little-fixing-core'
import type { Tune } from '../notes'
import type { Voice } from '../people'
import type { PlaceSound } from '../places'
import type { Roof } from '../rain'

/** Everything a village down the line sounds like. */
export interface VillageSound<People extends VillagePerson = VillagePerson, Inside extends RoomId = RoomId> {
  /** Each with a note of their own, which nobody at home has. */
  voices: Record<People, Voice>
  /** Made from a few bars of the organ’s melody, like the nine at home. */
  tune: Tune
  /** Outdoors, and in any room with nothing of its own in `rooms`. */
  place: PlaceSound
  rooms: Partial<Record<Inside, PlaceSound>>
  /** What is over your head in each room, for when it rains. */
  roofs: Partial<Record<Inside, Roof>>
}
