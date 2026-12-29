import type { Save } from '../rules/types'
import type { Room, Thing } from './types'
import { ownPrinters } from '../rules/printers'
import { look } from './saying'
import { tiles } from './types'
import { cat } from './uses'

/**
 * Your shop: printers in two rows down the left, the till at the right with the pegboard behind it, and the floor by the
 * door, which fills up. It is one chair, a tin of paint and an echo to begin with. It has room for four of them. There are
 * eight stands, because a village from when it had room for more keeps every one it has.
 */

/** Your printers are in here from the day you buy it until the day you buy the works. */
export const isYourWorkshop = (save: Save) => save.place === 'shop'
/** It fills up as the printers come: boxes with the third, a plant with the fourth. After the works they all stay. */
const hasHad = (printers: number) => (save: Save) => !isYourWorkshop(save) || ownPrinters(save).length >= printers
export const hasBoxes = hasHad(3)
export const hasPlant = hasHad(4)
/** Dev brings a lamp and a flask once he has asked to do nights. That is the first evening with five printers, not the minute you buy it. */
export const hasFlask = (save: Save) => save.seen.includes('dev-joins')

/** Where each bay on a bench starts, and how many tiles of it there are. A large printer fits in any of them. */
const BAYS = [[0, 3], [3, 2], [5, 3], [8, 2]] as const
const ROWS = [0, 4]

const printers = ROWS.flatMap((row, bench) => BAYS.map(([x, wide], bay): Thing => {
  const slot = bench * BAYS.length + bay
  return { id: `printer-${slot}`, at: tiles(x, row, wide, 3), use: { kind: 'printer', slot }, when: isYourWorkshop }
}))

export const shop: Room = {
  id: 'shop',
  area: 'street',
  name: 'Your shop',
  outside: false,
  width: 15,
  height: 11,
  map: [
    '##########.....',
    '##########.....',
    '##########.....',
    '...........####',
    '##########.####',
    '##########.....',
    '##########.....',
    '...............',
    '...............',
    '...............',
    '...............',
  ],
  things: [
    ...printers,
    { id: 'shelf', at: tiles(11, 0, 2), tap: tiles(11, -1, 2), use: { kind: 'shelf' }, when: isYourWorkshop },
    { id: 'pegboard', at: [...tiles(9, -1, 2), ...tiles(13, -1, 2)], tap: tiles(9, -4, 6, 3), use: { kind: 'pegboard' } },
    {
      id: 'little-fixings',
      at: ROWS.flatMap(row => tiles(0, row, 10, 3)),
      use: look('Look at the benches', 'Little fixings, in rows, with prices on. The printers have only gone up the road.'),
      when: save => !isYourWorkshop(save),
    },
    { id: 'counter', at: tiles(11, 3, 4, 2), use: look('Look at the till', 'The till. It goes ping when it opens, and so does Bex.') },
    { id: 'packing-table', at: tiles(11, 7, 3), use: look('Look at the table', 'Tape, string and brown paper. It’s an ordinary table with ambitions.') },
    { id: 'paint', at: tiles(3, 9), use: look('Look at the paint', 'One tin of paint. It was very nearly enough.'), when: save => !hasFlask(save) },
    { id: 'flask', at: tiles(3, 9), tap: tiles(3, 8), use: look('Look at the flask', 'Dev’s flask, and Dev’s lamp. The label on the flask says “day shift, hands off”.'), when: hasFlask },
    { id: 'boxes', at: [...tiles(0, 9, 2), ...tiles(0, 10, 2)], tap: tiles(0, 8, 2), use: look('Look at the boxes', 'The boxes the printers came in. Bex is keeping them. Nobody’s asked what for.'), when: hasBoxes },
    { id: 'plant', at: tiles(14, 10), tap: tiles(14, 9), use: look('Look at the plant', 'A plant, from Bex. The label says “thriving”. She’s written it on already, to save time.'), when: hasPlant },
    { id: 'cat', at: tiles(10, 9), use: cat.cat! },
  ],
  counters: tiles(11, 3, 4, 2),
  doors: [{ at: tiles(7, 11, 2), name: 'The high street', to: { room: 'street', entrance: 'from-shop' } }],
  entrances: { 'from-street': { at: { x: 7, y: 10 }, facing: 'up' } },
  spots: {
    'till': { at: { x: 12, y: 2 }, facing: 'down' },
    'packing': { at: { x: 12, y: 6 }, facing: 'down' },
    // In the chair, by the lamp.
    'night': { at: { x: 4, y: 9 }, facing: 'down' },
    // No lower than this, or the words along the bottom cover them.
    'scene-bex-joins': { at: { x: 8, y: 7 }, facing: 'down' },
    'scene-dev-joins': { at: { x: 6, y: 7 }, facing: 'down' },
  },
}
