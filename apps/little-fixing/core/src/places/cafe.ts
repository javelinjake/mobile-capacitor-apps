import type { Room } from './types'
import { weatherIs } from '../story/when'
import { allYear, look, rather } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

const broken = parts('cup-hooks', 'steam-tap-knob')

/**
 * The Chipped Mug: Sunita's counter at the right with the cups on the wall behind it, the window seat at the left, and
 * the wobbly table in the corner by the door. You can get behind the counter at both ends.
 */
export const cafe: Room = {
  id: 'cafe',
  area: 'street',
  name: 'The Chipped Mug',
  outside: false,
  width: 13,
  height: 9,
  map: [
    '##.##........',
    '.............',
    '........#....',
    '........#....',
    '.............',
    '.............',
    '.............',
    '.............',
    '.............',
  ],
  things: [
    { id: 'cup-hooks', at: tiles(7, 0, 5), tap: tiles(7, -4, 5, 4), use: broken['cup-hooks']! },
    { id: 'steam-tap-knob', at: tiles(6, 2, 2, 2), use: broken['steam-tap-knob']! },
    // A table to itself, and a saucer.
    { id: 'cat', at: tiles(2, 8), tap: tiles(2, 7), use: cat.cat! },
    { id: 'cakes', at: tiles(9, 2, 3, 2), use: look('Look at the cakes', 'Cakes. The last flapjack’s got a little flag in it. The flag says “Dev”.') },
    { id: 'menu', at: tiles(5, -1, 2), tap: tiles(5, -4, 2, 3), use: look('Read the board', '“Soup of the day: ask.” Then, smaller: “Go on. Ask.”') },
    {
      id: 'window-seat',
      at: [...tiles(3, 0, 2), ...tiles(0, 0, 2)],
      tap: tiles(0, -4, 5, 4),
      use: allYear(
        look('Look at the window seat', 'The window seat. It’s in the sun all afternoon. The cushion’s hardly been sat on.', { 'washing-machine-foot': { nextDay: 'The window seat. There’s a dent in the cushion about the size of a night shift.' } }),
        rather(weatherIs('rain', 'fog', 'snow'), 'The window seat. It’s the best place there is to watch it do that. The cushion’s hardly been sat on.'),
      ),
    },
    {
      id: 'tea-table',
      at: tiles(1, 5, 3),
      use: look('Look at the table', 'A table with a cloth on. Somebody’s had the middles out of all the biscuits.', { 'music-box-key': { nextDay: 'A table with a cloth on. All the spoons are straight. Mrs Lall’s been in.' } }),
    },
    {
      id: 'corner-table',
      at: tiles(10, 7, 3),
      use: look('Look at the table', 'A table in the corner. It wobbles. Nobody’s ever found the right bit of paper to go under it.', { 'suitcase-wheel': { nextDay: 'A notebook and a cold tea. There’s a train ticket folded up under the short leg.' } }),
    },
    { id: 'plant', at: tiles(0, 8), tap: tiles(0, 7), use: look('Look at the plant', 'It gets the end of everybody’s tea. It’s six foot tall and it never sleeps.') },
    { id: 'umbrellas', at: tiles(8, 8, 2), tap: tiles(8, 7), use: look('Look at the umbrellas', 'Five umbrellas. They were all left behind on the same day. It wasn’t raining.') },
  ],
  counters: tiles(6, 2, 6, 2),
  doors: [{ at: tiles(6, 9), name: 'The high street', to: { room: 'street', entrance: 'from-cafe' } }],
  entrances: { 'from-street': { at: { x: 6, y: 8 }, facing: 'up' } },
  spots: {
    'counter': { at: { x: 8, y: 1 }, facing: 'down' },
    'window': { at: { x: 2, y: 0 }, facing: 'down' },
    'table': { at: { x: 2, y: 4 }, facing: 'down' },
    'writing': { at: { x: 11, y: 6 }, facing: 'down' },
    'by-cup-hooks': { at: { x: 10, y: 1 }, facing: 'up' },
    'by-steam-tap-knob': { at: { x: 8, y: 1 }, facing: 'left' },
    // Up from her table, to tell you. The words along the bottom would cover her if she stayed there.
    'scene-ines-writes': { at: { x: 8, y: 4 }, facing: 'down' },
  },
}
