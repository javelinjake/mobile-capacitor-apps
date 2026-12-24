import type { Tile } from '../rules/walk'
import type { Room, RoomId } from './types'

function tiles(x: number, y: number, width: number, height: number): Tile[] {
  return Array.from({ length: width * height }, (_, index) => ({ x: x + index % width, y: y + Math.floor(index / width) }))
}

const room: Room = {
  id: 'room',
  width: 11,
  height: 10,
  blocked: [
    '##..#.####.',
    '##.........',
    '##.........',
    '##.........',
    '...........',
    '...........',
    '..........#',
    '...........',
    '...........',
    '#..........',
  ],
  things: [
    { id: 'printer', at: tiles(7, 0, 2, 1), tap: tiles(7, -2, 2, 2) },
    { id: 'pegboard', at: [{ x: 6, y: 0 }, { x: 9, y: 0 }], tap: [{ x: 6, y: -1 }, { x: 9, y: -1 }, { x: 6, y: -2 }, { x: 9, y: -2 }] },
    { id: 'bed', at: tiles(0, 0, 2, 4) },
    { id: 'lamp', at: [{ x: 4, y: 0 }], tap: tiles(4, -2, 1, 2) },
    { id: 'plant', at: [{ x: 0, y: 9 }], tap: [{ x: 0, y: 8 }] },
    { id: 'parcel', at: [{ x: 10, y: 6 }] },
  ],
  // Down the stairs.
  doors: [{ at: { x: 5, y: 10 }, to: { room: 'kitchen', at: { x: 5, y: 0 }, facing: 'down' } }],
  bex: { x: 7, y: 4 },
}

/** The front door is straight across from the stairs, so holding one direction takes you all the way out. */
const kitchen: Room = {
  id: 'kitchen',
  width: 11,
  height: 7,
  blocked: [
    '####....###',
    '...........',
    '...........',
    '.......##..',
    '...........',
    '...........',
    '..........#',
  ],
  things: [
    { id: 'kettle', at: tiles(1, 0, 2, 1), tap: tiles(1, -1, 2, 1) },
    { id: 'table', at: tiles(7, 3, 2, 1), tap: tiles(7, 2, 2, 1) },
    { id: 'wellies', at: [{ x: 10, y: 6 }] },
  ],
  doors: [
    { at: { x: 5, y: -1 }, tap: tiles(5, -3, 1, 2), to: { room: 'room', at: { x: 5, y: 9 }, facing: 'up' } },
    { at: { x: 5, y: 7 }, to: { room: 'garden', at: { x: 13, y: 7 }, facing: 'down' } },
  ],
  bex: { x: 3, y: 1 },
}

const garden: Room = {
  id: 'garden',
  width: 26,
  height: 19,
  blocked: [
    ...Array.from({ length: 7 }, () => '#'.repeat(26)),
    '#########.........########',
    '#########......##.########',
    '#########.........########',
    '#########.........########',
    '#############.############',
    '.................#........',
    '..........................',
    '..........................',
    '.......#..#.........#.....',
    ...Array.from({ length: 3 }, () => '#'.repeat(26)),
  ],
  things: [
    { id: 'gate', at: [{ x: 13, y: 11 }] },
    { id: 'butt', at: [{ x: 9, y: 6 }], tap: [{ x: 9, y: 5 }] },
    { id: 'beans', at: tiles(15, 8, 2, 1), tap: tiles(15, 7, 2, 1) },
    { id: 'sign', at: [{ x: 17, y: 12 }], tap: [{ x: 17, y: 11 }] },
    { id: 'cat', at: [{ x: 10, y: 15 }] },
    { id: 'street-lamp', at: [{ x: 7, y: 15 }, { x: 20, y: 15 }] },
  ],
  doors: [
    { at: { x: 13, y: 6 }, tap: [{ x: 13, y: 5 }], to: { room: 'kitchen', at: { x: 5, y: 6 }, facing: 'up' } },
    ...tiles(26, 12, 1, 4).map(at => ({ at, tap: [{ x: at.x - 1, y: at.y }], to: 'street' as const })),
  ],
  bex: { x: 15, y: 10 },
}

export const rooms: Record<RoomId, Room> = { room, kitchen, garden }

/** Where the game starts, and where you wake up. */
export const HOME = { room: 'room', at: { x: 5, y: 5 }, facing: 'down' } as const
export const BEDSIDE = { room: 'room', at: { x: 2, y: 3 }, facing: 'left' } as const
