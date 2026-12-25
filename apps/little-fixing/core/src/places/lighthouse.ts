import type { Room } from './types'
import { look } from './saying'
import { tiles } from './types'
import { cat } from './uses'

export { lensRoom } from './lens-room'

/**
 * The tower, seen from the side with the wall cut away. Five floors, seven rows each, one row to walk along. The stairs
 * go up at the right, then the left, and so on to the top, and everything stands along the wall behind you.
 */
export const lighthouse: Room = {
  id: 'lighthouse',
  area: 'lighthouse',
  name: 'The lighthouse',
  outside: false,
  width: 20,
  height: 40,
  map: [
    '####################',
    '####################',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    // The lamp oil and the ropes.
    '##................##',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    // The keeper's kitchen.
    '##................##',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    // The bunks.
    '##................##',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    '####..##############',
    // The boat.
    '##................##',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    '##############..####',
    // The stores.
    '##................##',
    '####################',
    '####################',
  ],
  things: [
    { id: 'stores', at: tiles(5, 36, 3), tap: tiles(5, 33, 3, 3), use: look('Look at the shelves', 'Tinned peaches, wicks, brass polish, more peaches. He was ready for a very particular winter.') },
    { id: 'barrel', at: tiles(9, 36), tap: tiles(9, 35), use: look('Look in the barrel', 'Ship’s biscuits. You try one. You put it back, and it’s none the worse.') },
    { id: 'parcel', at: tiles(11, 36), use: look('Look at the parcel', 'A parcel. “For the keeper.” The postmark’s 22 years old. It rattles. You leave it for him.') },
    { id: 'boat', at: tiles(7, 29, 6), tap: tiles(7, 27, 6, 2), use: look('Look at the boat', 'A rowing boat, up a flight of stairs. It’s called “Just In Case”. Nobody ever said in case of what.') },
    { id: 'bunks', at: tiles(9, 22, 4), tap: tiles(9, 19, 4, 3), use: look('Look at the bunks', 'Two bunks. The top one’s been made every day of its life. The bottom one was for the cat.') },
    { id: 'boots', at: tiles(7, 22), use: look('Look at the boots', 'The keeper’s boots, side by side, facing the stairs. They’re ready when you are.') },
    { id: 'table', at: tiles(8, 15, 4), tap: tiles(8, 13, 4, 2), use: look('Look at the table', 'A table for four, laid for four. The dust’s the same depth on every plate.', { 'lens-gear': { nextDay: 'A table for four, laid for four. Somebody’s been up with a cloth. There’s one crumb.' } }) },
    { id: 'stove', at: tiles(16, 15, 2), tap: tiles(16, 13, 2, 2), use: look('Look at the stove', 'A stove, and a kettle with a dent in it. The dent’s the shape of a low beam.') },
    { id: 'oil', at: tiles(3, 8, 3), tap: tiles(3, 7, 3), use: look('Look at the drums', 'Lamp oil. Three drums, all full. Nobody ran out. That was never what it was.') },
    { id: 'logbook', at: tiles(8, 8, 2), tap: tiles(8, 7, 2), use: look('Read the logbook', 'The logbook. Every night for forty years, it says “Lit”. Then there’s a lot of paper.', { 'lens-gear': 'The logbook. After all the empty pages, one line, in new ink. “Lit.”' }) },
    { id: 'ropes', at: tiles(11, 8, 2), tap: tiles(11, 6, 2, 2), use: look('Look at the ropes', 'Ropes, all coiled the same way. One’s coiled the other way. It’s got a label. “Sorry.”') },
    { id: 'cat', at: tiles(16, 3), tap: tiles(16, 2), use: cat.cat! },
  ],
  doors: [
    { at: tiles(1, 37), tap: tiles(0, 35, 2, 3), name: 'The harbour', to: { room: 'harbour', entrance: 'from-lighthouse' } },
    { at: tiles(14, 1, 2), tap: tiles(14, 0, 2), name: 'The lens room', to: { room: 'lens-room', entrance: 'from-lighthouse' } },
  ],
  entrances: {
    'from-harbour': { at: { x: 3, y: 37 }, facing: 'right' },
    'from-lens-room': { at: { x: 14, y: 3 }, facing: 'down' },
  },
  // Whoever carries a piece comes in with you, so nobody is ever seen waiting on these.
  spots: Object.fromEntries(tiles(6, 37, 8).map((at, index) => [`scene-carry-${index + 1}`, { at, facing: 'left' as const }])),
}
