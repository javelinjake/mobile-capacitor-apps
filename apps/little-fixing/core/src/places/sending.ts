import type { Room, RoomId } from './types'
import { isFarMapUp } from '../rules/sending'
import { tiles } from './types'

/** Pat’s map of everywhere that has written to you, on an easel in the post office. It faces the plans from the other side of the way in. */
export function withFarMap(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const room = rooms['post-office']
  return { ...rooms, 'post-office': { ...room, things: [...room.things, { id: 'far-map', at: tiles(3, 6, 2), tap: tiles(3, 4, 2, 2), use: { kind: 'far-map' }, when: isFarMapUp }] } }
}
