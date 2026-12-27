import type { Save } from '../rules/types'
import type { Room, RoomId, Thing } from './types'
import numbers from '../games/apart.json'
import { doorOnDay, isBenchUp, isSkipHere, onTheKerb } from '../rules/kerb'
import { tiles } from './types'

/**
 * What kerb day puts on the maps: a place by each door for something to be left at, the skip by the works, and the bench in
 * your room. Where each one is comes from `games/apart.json`. They all stand against a wall, so none is ever in the way.
 */

type Spot = readonly [x: number, y: number, width?: number, height?: number]
const spot = (at: readonly number[]) => tiles(...at as unknown as Spot)

const { doors, skip, bench } = numbers

function thingsIn({ id: room }: Room): Thing[] {
  return [
    ...doors.filter(door => door.room === room).map((door): Thing => ({
      id: door.id,
      at: spot(door.at),
      use: { kind: 'kerb', from: 'kerb' },
      when: (save: Save) => onTheKerb(save) !== null && doorOnDay(save.day).id === door.id,
    })),
    ...(skip.room === room ? [{ id: skip.id, at: spot(skip.at), tap: spot(skip.tap), use: { kind: 'kerb' as const, from: 'skip' as const }, when: isSkipHere }] : []),
    // Nobody needs a bench until there is something to put on it: something off the kerb, or the tin with the puzzles in.
    ...(bench.room === room ? [{ id: bench.id, at: spot(bench.at), tap: spot(bench.tap), use: { kind: 'workbench' as const }, when: isBenchUp }] : []),
  ]
}

export function withKerb(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const things = thingsIn(room)
    return [room.id, things.length === 0 ? room : { ...room, things: [...room.things, ...things] }]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}
