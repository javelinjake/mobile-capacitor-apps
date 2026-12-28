import type { Room, RoomId, Thing } from './types'
import { isOnToday, smallThings } from '../rules/small-things'
import { tiles } from './types'

/** What is only there on the day: things that have blown about, and whatever goes with a patch to cover. The rest of the small things use what is there already. */
export const smallSpot = (id: string, spot: number): string => `${id}-${spot + 1}`

function thingsIn(room: RoomId): Thing[] {
  return smallThings.flatMap((thing): Thing[] => {
    if (thing.kind === 'line' && thing.room === room)
      return [{ id: thing.id, at: tiles(...thing.at), use: { kind: 'small', thing: thing.id, spot: 0 }, when: save => isOnToday(save, thing.id) }]
    if (thing.kind === 'blown' && thing.room === room)
      return thing.spots.map((at, spot) => ({ id: smallSpot(thing.id, spot), at: tiles(...at), use: { kind: 'small', thing: thing.id, spot }, when: save => isOnToday(save, thing.id) && !save.small.got.includes(spot) }))
    return []
  })
}

/** The same rooms, with those in them. */
export function withSmallThings(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  return Object.fromEntries(Object.entries(rooms).map(([id, room]) => {
    const own = thingsIn(id as RoomId)
    return [id, own.length > 0 ? { ...room, things: [...room.things, ...own] } : room]
  })) as Record<RoomId, Room>
}
