import type { Save } from '../rules/types'
import type { Room, RoomId, Standing, Thing } from './types'
import { isShown } from '../rules/quests'
import { village } from '../rules/village'
import { tiles } from './types'

/** The things side quests put on the maps, and where whoever asked stands to watch one go in. All of it is in `quests.json`. */

function thingsIn(room: RoomId): Thing[] {
  return village.quests.list.flatMap(quest => quest.things.filter(thing => thing.room === room).map((thing): Thing => ({
    id: thing.id,
    at: tiles(...thing.at),
    ...(thing.tap ? { tap: tiles(...thing.tap) } : {}),
    use: thing.part ? { kind: 'part', part: thing.part } : { kind: 'quest', quest: quest.id },
    when: (save: Save) => isShown(save, quest, thing),
  })))
}

function spotsIn(room: RoomId): Record<string, Standing> {
  return Object.fromEntries(village.quests.list.flatMap(({ stands, things }) => Object.entries(stands)
    .filter(([name]) => things.some(({ part, room: where }) => where === room && part !== undefined && (name === part || name === `${part}-2`)))
    .map(([name, { x, y, facing }]) => [`by-${name}`, { at: { x, y }, facing }])))
}

/**
 * The same maps, with room made for the side quests. Theirs come first in a room: where two things share a tile, A gets
 * you the first one, and Sunita’s corner table was only ever something to look at.
 */
export function withQuests(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const things = thingsIn(room.id)
    return [room.id, things.length === 0 ? room : { ...room, things: [...things, ...room.things], spots: { ...room.spots, ...spotsIn(room.id) } }]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}
