import type { Room } from './types'
import { look } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

const broken = parts('dome-wheel', 'star-map-pins')

/**
 * Inside the dome, one round room: Ida's kitchen where the wall comes forward at the left, the wheel beside it, the
 * telescope in the middle of everything, and the star map at the right.
 */
export const dome: Room = {
  id: 'dome',
  area: 'observatory',
  name: 'The observatory',
  outside: false,
  width: 17,
  height: 9,
  map: [
    '#####........####',
    '#####...........#',
    '#####............',
    '.................',
    '........###....##',
    '........###.#####',
    '###............##',
    '##.............##',
    '####.........####',
  ],
  things: [
    { id: 'dome-wheel', at: tiles(5, 0, 2), tap: tiles(5, -3, 2, 3), use: broken['dome-wheel']! },
    // The wall comes down as it goes round, so the map is a row lower at its right-hand end.
    { id: 'star-map-pins', at: [...tiles(12, -1), ...tiles(13, 0, 2)], tap: [...tiles(12, -3, 3, 2), ...tiles(13, -1, 2)], use: broken['star-map-pins']! },
    { id: 'telescope', at: tiles(8, 4, 3, 2), tap: [...tiles(7, -4, 4, 4), ...tiles(8, 2, 3, 2)], use: look('Look in the telescope', 'You look in. There’s a speck on the glass. It’s Saturn.') },
    { id: 'cups', at: tiles(0, 2, 3), tap: tiles(0, -1, 3, 3), use: look('Look at the cups', 'Three cups. One’s chipped where a thumb goes. The other two still have the price on.', { 'star-map-pins': { nextDay: 'Four cups now. The small one says “WREN”. She wrote it on herself, in pen.' } }) },
    { id: 'soup', at: tiles(3, 2, 2), tap: tiles(3, -1, 2, 3), use: look('Look in the pan', 'Soup. It’s yesterday’s, with things added. It’s less of a meal and more of a tradition.') },
    { id: 'postcards', at: tiles(0, 6, 2), tap: tiles(0, 4, 2, 2), use: look('Look in the drawer', 'Postcards, one for every week. “Dear Bex.” They’re all stamped. None of them is posted.') },
    { id: 'cat', at: tiles(2, 6), tap: tiles(2, 5), use: cat.cat! },
    { id: 'clocks', at: tiles(9, -1), tap: tiles(9, -2), use: look('Look at the clocks', 'Two clocks. One’s for the village and one’s for the stars. They’re four minutes apart and not speaking.') },
    { id: 'armchair', at: tiles(12, 5, 2), tap: tiles(12, 4, 2), use: look('Look at the armchair', 'An armchair, and a book about gears on the arm of it. The bookmark’s been at the same page for some time.') },
    { id: 'bed', at: tiles(15, 4, 2, 3), tap: tiles(15, 3, 2), use: look('Look at the bed', 'A narrow bed, made so tight you could bounce a bolt off it. There’s a bolt.') },
  ],
  doors: [{ at: tiles(8, 9), name: 'The hill', to: { room: 'observatory', entrance: 'from-dome' } }],
  entrances: { 'from-observatory': { at: { x: 8, y: 8 }, facing: 'up' } },
  spots: {
    'telescope': { at: { x: 7, y: 5 }, facing: 'right' },
    'map': { at: { x: 11, y: 0 }, facing: 'right' },
    'by-dome-wheel': { at: { x: 7, y: 0 }, facing: 'left' },
    'by-star-map-pins': { at: { x: 15, y: 1 }, facing: 'left' },
    'by-star-map-pins-2': { at: { x: 11, y: 1 }, facing: 'right' },
    // Just inside the door, one each side of you.
    'scene-meeting-ida': { at: { x: 6, y: 7 }, facing: 'right' },
    'scene-meeting-ida-2': { at: { x: 10, y: 7 }, facing: 'left' },
  },
}
