import type { Room } from './types'
import { tiles } from './types'
import { ways } from './ways'
import { worksThings } from './works-things'

/**
 * Unit 4, the old Marlow Fixings works, under one roof. Up the middle of the hall: the street door, the old gear, the
 * inside door with the name over it, and in the pattern room the small door to the hill. The three printer bays are side
 * by side along the back wall, with the skylight before them. In front of the bays are the canteen and the belt.
 */

/** The pattern room, the way up to the skylight, then the bays with a rail between each and the next. */
const back = [
  '####.....##.#.#',
  '..........#...#',
  '..........#...#',
  '.###......#...#',
  '.###......#...#',
  '..........#...#',
  '..........#...#',
  // The inside door, with the name over it.
  '######..###...#',
  '######..###...#',
  '######..###...#',
]
/** Tables of printers with a way down one side: four in a row in the first bay, and three in the others. */
const TABLES = '###########.##########.#.########'
const FLOOR = '............##.........#.........'
const ONE_TABLE = '###########.##.........#.........'
const bays = [
  TABLES,
  FLOOR,
  TABLES,
  TABLES,
  TABLES,
  FLOOR,
  ONE_TABLE,
  // A lamp and an armchair, in the last bay.
  '###########.##.........#...###...',
  ONE_TABLE,
  FLOOR,
]

/** The hall, the canteen, and the floor where the parcels go out. */
const front = [
  '.....####.......###############.................',
  '##...####.......###############..###############',
  '##...####.......###############..###############',
  '.....####.........######.#...##.................',
  '..............................#............#####',
  '..................####..####..#............#####',
  '..................####..####.....#.........#####',
  '##..........##....####..####.....#....##...#####',
  '##............................#.................',
  '..............................#.................',
]

export const works: Room = {
  id: 'works',
  area: 'works',
  name: 'Unit 4',
  outside: false,
  width: 48,
  height: 24,
  map: [
    ...back.map((row, y) => row + bays[y]!),
    `#####....##...#${FLOOR}`,
    // The aisle, with the truck at the end of its rails.
    '.'.repeat(48),
    `${'.'.repeat(44)}##..`,
    '.'.repeat(48),
    ...front,
  ],
  things: worksThings,
  doors: [
    { at: tiles(-1, 12, 1, 2), tap: tiles(0, 12, 1, 2), name: 'The old station', to: { room: 'station', entrance: 'from-works' } },
    { at: tiles(6, 24, 2), tap: tiles(6, 23, 2), name: 'The high street', to: { room: 'street', entrance: 'from-works' } },
    { at: tiles(8, -1), tap: tiles(8, -3, 1, 2), name: 'The hill path', to: { room: 'observatory', entrance: 'from-works' }, shut: ways.observatory },
  ],
  entrances: {
    'from-station': { at: { x: 1, y: 12 }, facing: 'right' },
    'from-street': { at: { x: 6, y: 22 }, facing: 'up' },
    'from-observatory': { at: { x: 8, y: 1 }, facing: 'down' },
  },
  spots: {
    // Sunita at the end of her counter, Tomasz where the boxes come to him, and Ida by the gear.
    'canteen': { at: { x: 24, y: 17 }, facing: 'down' },
    'belt': { at: { x: 36, y: 17 }, facing: 'up' },
    'gear': { at: { x: 10, y: 15 }, facing: 'left' },
    'by-pattern-drawer-pulls': { at: { x: 4, y: 1 }, facing: 'left' },
    'by-skylight-catch': { at: { x: 13, y: 2 }, facing: 'left' },
    'by-canteen-urn-tap': { at: { x: 21, y: 18 }, facing: 'left' },
    // The end you come to first from the printers, so you can see who is talking. There is a way past him on his other side.
    'by-belt-roller': { at: { x: 32, y: 15 }, facing: 'right' },
    'by-telescope-focus-knob': { at: { x: 7, y: 2 }, facing: 'up' },
    'by-telescope-focus-knob-2': { at: { x: 6, y: 1 }, facing: 'right' },
    'scene-the-note': { at: { x: 6, y: 1 }, facing: 'right' },
    // By the bench he took it from.
    'scene-dov-gives-back': { at: { x: 3, y: 15 }, facing: 'right' },
    'scene-tomasz-joins': { at: { x: 32, y: 15 }, facing: 'right' },
    'scene-wren-joins': { at: { x: 5, y: 4 }, facing: 'right' },
    'scene-sunita-canteen': { at: { x: 21, y: 18 }, facing: 'down' },
  },
}
