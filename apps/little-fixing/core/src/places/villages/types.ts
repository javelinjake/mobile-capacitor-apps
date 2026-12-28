import type { VillagePerson } from '../../rules/types'
import type { Room, RoomId, Stay } from '../types'

/** The maps of one village, by room, and the day of everybody who lives there. */
export interface VillagePlaces {
  rooms: Partial<Record<RoomId, Room>>
  people: Partial<Record<VillagePerson, Stay[]>>
}
