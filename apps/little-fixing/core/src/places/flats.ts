import type { Save } from '../rules/types'
import type { Room } from './types'
import { wrenIsAsleep } from '../story/when'
import { look } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

const broken = parts('digger-wheel', 'washing-machine-foot', 'music-box-key')
/**
 * “She’s asleep. She’s holding it.” So for the rest of that day the digger is in bed, and not on the mat. Unless you are
 * doing the wheel again: then it has to be back on the mat, or there would be nothing to fit it to.
 */
export const isHoldingIt = (save: Save) => wrenIsAsleep(save) && save.fitted['digger-wheel'] !== undefined && !save.asked.includes('digger-wheel')

/**
 * The flats, with the fronts off. You come in at the bottom, by the bicycles, with Dev's on your left. Straight up the
 * steps is the landing, with Marta and Wren's at one end of it and Mrs Lall's at the other.
 */
export const flats: Room = {
  id: 'flats',
  area: 'street',
  name: 'The flats',
  outside: false,
  width: 14,
  height: 12,
  map: [
    '.......#......',
    '.......#......',
    '.......#......',
    '.......#......',
    '..............',
    '..............',
    '#########..###',
    '#########..###',
    '.......#......',
    '.......#......',
    '..............',
    '..............',
  ],
  things: [
    // Marta and Wren's.
    { id: 'digger-wheel', at: tiles(1, 1, 2), use: broken['digger-wheel']!, when: save => !isHoldingIt(save) },
    { id: 'tea-towel', at: tiles(1, 1, 2), use: look('Look at the tea towel', 'The tea towel, folded. It’s had a hard week. The digger’s gone to bed.'), when: isHoldingIt },
    { id: 'bath', at: tiles(0, 0, 3), tap: tiles(0, -1, 3), use: look('Look at the bath', 'The bath. There’s a tidemark, and under it a second tidemark, with tyre tracks.') },
    {
      id: 'drawers',
      at: tiles(3, 0, 2),
      tap: tiles(3, -2, 2, 2),
      use: look('Look at the doorbell', 'A doorbell, in nineteen pieces. Wren says it’s resting.', { 'belt-roller': 'The doorbell’s back in one piece. It plays the cricket now. Nobody knows how.' }),
    },
    { id: 'wrens-bed', at: tiles(5, 0, 2, 3), use: look('Look under the bed', 'Eleven broken things, under a bed. They’re in order of how sorry she is.', { 'star-map-pins': { nextDay: 'Seven broken things and four mended ones, under a bed. The mended ones get the pillow.' } }), when: save => !wrenIsAsleep(save) },
    { id: 'wren-asleep', at: tiles(5, 0, 2, 3), use: look('Look at Wren', 'Wren, asleep, with one shoe on. She was only going to wait.'), when: save => wrenIsAsleep(save) && !isHoldingIt(save) },
    { id: 'wren-and-digger', at: tiles(5, 0, 2, 3), use: look('Look at Wren', 'Wren, asleep, holding a digger. It’s got four wheels. She’s got her hand on the new one.'), when: isHoldingIt },
    { id: 'suitcase', at: tiles(0, 3), use: look('Look at the suitcase', 'Marta’s suitcase. She came for a summer. There’s a tomato plant in it now.') },

    // Mrs Lall's. The chair is in the window, and the window is open.
    { id: 'music-box-key', at: tiles(12, 0, 2), tap: tiles(12, -2, 2, 2), use: broken['music-box-key']! },
    {
      id: 'lalls-window',
      at: [...tiles(8, 0, 3), ...tiles(8, 1), ...tiles(10, 1)],
      tap: tiles(8, -3, 3, 3),
      use: look('Look out of the window', 'You can see the whole street from here, and hear most of it. There’s a cushion on the sill, for elbows.'),
    },
    { id: 'lalls-plant', at: tiles(13, 3), tap: tiles(13, 2), use: look('Look at the plant', 'Every leaf’s been dusted. It’s standing up very straight. So are you, now.') },

    // The landing.
    { id: 'fire-bucket', at: tiles(0, 5), use: look('Look at the bucket', 'A fire bucket. It’s full of sand, one spade, and the start of a very good castle.') },

    // Dev's. It is always the middle of the night in there.
    { id: 'washing-machine-foot', at: tiles(6, 10, 3), tap: tiles(6, 9), use: broken['washing-machine-foot']! },
    { id: 'devs-bed', at: tiles(0, 8, 2, 4), use: look('Look at the bed', 'Dev’s bed. The sign on it says “Do not disturb”. It’s facing the washing machine.', { 'washing-machine-foot': { nextDay: 'Dev’s bed. It looks slept in. Properly slept in. There’s a dribble.' } }) },
    { id: 'clocks', at: tiles(3, 8, 2), tap: tiles(3, 7, 2), use: look('Look at the alarm clocks', 'Four alarm clocks, all set for tea time. One of them’s facing the wall. It knows why.') },
    { id: 'toast', at: tiles(5, 8, 2), tap: tiles(5, 7, 2), use: look('Look at the toast', 'One slice of toast. It’s either breakfast or tea. The toast isn’t sure either.') },

    // The bottom of the stairs.
    {
      id: 'bicycles',
      at: tiles(11, 8, 3),
      use: look('Look at the bicycles', 'Two bicycles, locked to each other. Nobody’s found out which one’s got the key.'),
    },
    { id: 'post', at: tiles(11, 7, 3), tap: tiles(11, 6, 3), use: look('Look at the post', 'Six pigeonholes. Mrs Lall’s is alphabetical.') },
    { id: 'cat', at: tiles(12, 10), use: cat.cat! },
  ],
  doors: [{ at: tiles(9, 12, 2), name: 'The high street', to: { room: 'street', entrance: 'from-flats' } }],
  entrances: { 'from-street': { at: { x: 9, y: 11 }, facing: 'up' } },
  spots: {
    'wren': { at: { x: 4, y: 2 }, facing: 'left' },
    'marta': { at: { x: 2, y: 3 }, facing: 'right' },
    // In her chair.
    'lall': { at: { x: 9, y: 1 }, facing: 'down' },
    'dev': { at: { x: 3, y: 10 }, facing: 'right' },
    'by-digger-wheel': { at: { x: 3, y: 1 }, facing: 'left' },
    'by-music-box-key': { at: { x: 11, y: 0 }, facing: 'right' },
    'by-washing-machine-foot': { at: { x: 5, y: 10 }, facing: 'right' },
  },
}
