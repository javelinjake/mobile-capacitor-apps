import type { Save } from '../rules/types'
import type { Room } from './types'
import { postcardsUp } from '../rules/away'
import { onTheStep } from '../rules/deliveries'
import { isCatIn } from '../rules/house'
import { isAfterTheLight } from '../rules/other-light'
import { inMonths, isMorningAfter, isPlanted } from '../story/when'
import { allYear, look, rather } from './saying'
import { tiles } from './types'
import { ways } from './ways'
import { yourCup } from './your-cup'

/** Your bedroom, the kitchen under it, and the garden. */

/** Your printers live up here until there is somewhere bigger. */
const isYourWorkshop = (save: Save) => save.place === 'box-room'

export const bedroom: Room = {
  id: 'bedroom',
  area: 'home',
  name: 'Your room',
  outside: false,
  width: 11,
  height: 10,
  map: [
    '##..#.#####',
    '##.........',
    '##.........',
    '##.........',
    '##.........',
    '##.........',
    '##........#',
    '...........',
    '...........',
    '#..........',
  ],
  things: [
    { id: 'printer-0', at: tiles(7, 0), tap: tiles(7, -2, 2, 2), use: { kind: 'printer', slot: 0 }, when: isYourWorkshop },
    { id: 'printer-1', at: tiles(6, 0), tap: tiles(5, -2, 2, 2), use: { kind: 'printer', slot: 1 }, when: isYourWorkshop },
    { id: 'printer-feet', at: tiles(8, 0), use: { kind: 'part', part: 'printer-feet' } },
    { id: 'shelf', at: tiles(9, 0, 2), tap: tiles(9, -1, 2), use: { kind: 'shelf' }, when: isYourWorkshop },
    // The board is up the wall behind all of them, and you get to it at the end of the desk.
    { id: 'pegboard', at: tiles(5, 0), tap: tiles(5, -3, 6, 3), use: { kind: 'pegboard' } },
    // Over the bed, so from beside the pillow it is them, and from anywhere further down it is the bed.
    { id: 'postcards', at: tiles(1, 0), tap: tiles(0, -3, 2, 3), use: { kind: 'postcards' }, when: save => postcardsUp(save) > 0 },
    { id: 'bed', at: tiles(0, 0, 2, 4), use: { kind: 'bed' } },
    // On the end of the bench that `kerb.ts` puts here, under the jar.
    { id: 'puzzle-tin', at: tiles(10, 3), tap: tiles(10, 2), use: { kind: 'tin' }, when: isAfterTheLight },
    yourCup,
    { id: 'shelf-pegs', at: tiles(0, 7, 2), tap: tiles(0, 5, 2, 2), use: { kind: 'part', part: 'shelf-pegs' } },
    { id: 'lamp', at: tiles(4, 0), tap: tiles(4, -2, 1, 2), use: { kind: 'look', label: 'Look at the lamp', says: ['A lamp. You printed the shade.'] } },
    { id: 'plant', at: tiles(0, 9), tap: tiles(0, 8), use: { kind: 'look', label: 'Look at the plant', says: ['Bex says it’s thriving. Bex is being kind.'] } },
    {
      id: 'parcel',
      at: tiles(10, 6),
      use: {
        kind: 'look',
        label: 'Look at the parcel',
        says: ['A parcel to post. You can’t get out of the garden yet.'],
        later: [{ after: 'gate-handle', says: ['A parcel to post. The post office is on the high street.'] }],
      },
    },
  ],
  doors: [
    // Down the stairs.
    { at: tiles(5, 10), name: 'The stairs down', to: { room: 'kitchen', entrance: 'from-bedroom' } },
    { at: tiles(11, 4), name: 'The bathroom', to: { room: 'bathroom', entrance: 'from-bedroom' } },
  ],
  entrances: {
    'start': { at: { x: 5, y: 5 }, facing: 'down' },
    'bedside': { at: { x: 2, y: 3 }, facing: 'left' },
    'from-kitchen': { at: { x: 5, y: 9 }, facing: 'up' },
    'from-bathroom': { at: { x: 10, y: 4 }, facing: 'left' },
  },
  spots: {
    'bex': { at: { x: 7, y: 4 }, facing: 'down' },
    'scene-first-morning': { at: { x: 7, y: 4 }, facing: 'left' },
    'scene-morning-after': { at: { x: 3, y: 5 }, facing: 'left' },
    'by-printer-feet': { at: { x: 9, y: 2 }, facing: 'left' },
    'by-shelf-pegs': { at: { x: 3, y: 7 }, facing: 'left' },
  },
}

/** The front door is straight across from the stairs, so holding one direction takes you all the way out. */
export const kitchen: Room = {
  id: 'kitchen',
  area: 'home',
  name: 'The kitchen',
  outside: false,
  width: 11,
  height: 7,
  map: [
    '####....###',
    '...........',
    '...........',
    '.......##..',
    '...........',
    '...........',
    '..........#',
  ],
  things: [
    { id: 'kettle', at: tiles(1, 0, 2), tap: tiles(1, -1, 2), use: { kind: 'look', label: 'Look at the kettle', says: ['The kettle. It has either just boiled or is just about to.'] } },
    { id: 'table', at: tiles(7, 3, 2), tap: tiles(7, 2, 2), use: { kind: 'look', label: 'Look at the table', says: ['Two people live here. There are five mugs on the table.'] } },
    { id: 'wellies', at: tiles(10, 6), use: { kind: 'look', label: 'Look at the wellies', says: ['Bex’s wellies. The left one has a seedling in it.'] } },
  ],
  doors: [
    { at: tiles(5, -1), tap: tiles(5, -3, 1, 2), name: 'The stairs up', to: { room: 'bedroom', entrance: 'from-kitchen' } },
    { at: tiles(5, 7), name: 'The front door', to: { room: 'garden', entrance: 'from-kitchen' } },
  ],
  entrances: {
    'from-bedroom': { at: { x: 5, y: 0 }, facing: 'down' },
    'from-garden': { at: { x: 5, y: 6 }, facing: 'up' },
  },
  spots: {
    'kettle': { at: { x: 3, y: 1 }, facing: 'down' },
    'table': { at: { x: 8, y: 4 }, facing: 'up' },
    'scene-the-drawing': { at: { x: 6, y: 3 }, facing: 'right' },
    'scene-the-bolt': { at: { x: 6, y: 3 }, facing: 'right' },
  },
}

const lamp = { kind: 'look', label: 'Look at the lamp', says: ['A street lamp. It works. Nobody knows why.'] } as const

export const garden: Room = {
  id: 'garden',
  area: 'home',
  name: 'The front garden',
  outside: true,
  width: 26,
  height: 19,
  map: [
    ...Array.from({ length: 7 }, () => '#'.repeat(26)),
    '#########..........#######',
    '#########......##..#######',
    '#########..........#######',
    '#########..........#######',
    '#############.############',
    '.................#........',
    '..........................',
    '..........................',
    '.......#..#.........#.....',
    ...Array.from({ length: 3 }, () => '#'.repeat(26)),
  ],
  things: [
    { id: 'gate', at: tiles(13, 11), use: { kind: 'part', part: 'gate-handle' }, clearedBy: 'gate-handle' },
    {
      // At the end of the step, so there is still a way out of the house.
      id: 'on-the-step',
      at: tiles(12, 7),
      tap: tiles(12, 6),
      when: isMorningAfter,
      use: {
        kind: 'look',
        label: 'Say hello',
        says: [
          'A man on your front step, enjoying it. “It’s only a shelf bracket,” he says. “No hurry.”',
          '“The shelf’s resting on a cake tin for now. They’re getting on very well.”',
          '“There’s always some little thing, isn’t there? I find that a comfort.”',
        ],
      },
    },
    // Along from the front door, on the side nobody walks: the gate is straight down, and the garage is the other way.
    { id: 'parcel', at: tiles(11, 7), tap: tiles(11, 6), when: save => onTheStep(save).length > 0, use: { kind: 'delivery' } },
    { id: 'butt', at: tiles(9, 6), tap: tiles(9, 5), use: allYear(look('Look in the water butt', 'The water butt. Full of rain, and one very calm frog.'), rather(inMonths('December', 'January', 'February'), 'The water butt. There’s ice on the top, and one very calm frog somewhere underneath it.')) },
    { id: 'beans', at: tiles(15, 8, 2), tap: tiles(15, 7, 2), use: allYear(look('Look at the beans', 'Runner beans. They’ve already run as far as the top.'), rather(isPlanted('beans', 'coming'), 'Runner beans. They’ve only just set off.'), rather(isPlanted('beans', 'bare'), 'Canes, for runner beans. They’ve run off for the winter.')) },
    { id: 'sign', at: tiles(17, 12), tap: tiles(17, 11), use: { kind: 'look', label: 'Read the sign', says: ['Right: the high street. Left: the allotments. Somebody has added “ha”.'] } },
    { id: 'cat', at: tiles(10, 15), use: { kind: 'look', label: 'Say hello', says: ['The cat has all of its parts.'] }, when: save => !isCatIn(save) },
    { id: 'lamp-left', at: tiles(7, 15), use: { ...lamp, says: [...lamp.says] } },
    { id: 'lamp-right', at: tiles(20, 15), use: { ...lamp, says: [...lamp.says] } },
  ],
  doors: [
    { at: tiles(13, 6), tap: tiles(13, 5), name: 'The front door', to: { room: 'kitchen', entrance: 'from-garden' } },
    { at: tiles(17, 6, 2), tap: tiles(17, 4, 2, 2), name: 'The garage', to: { room: 'garage', entrance: 'from-garden' }, shut: ways.garage },
    { at: tiles(26, 12, 1, 4), tap: tiles(25, 12, 1, 4), name: 'The high street', to: { room: 'street', entrance: 'from-garden' } },
    { at: tiles(-1, 12, 1, 4), tap: tiles(0, 12, 1, 4), name: 'The allotments', to: { room: 'allotments', entrance: 'from-garden' }, shut: ways.allotments },
  ],
  entrances: {
    'from-kitchen': { at: { x: 13, y: 7 }, facing: 'down' },
    'from-garage': { at: { x: 17, y: 7 }, facing: 'down' },
    'from-street': { at: { x: 24, y: 13 }, facing: 'left' },
    'from-allotments': { at: { x: 1, y: 13 }, facing: 'right' },
  },
  spots: {
    'beans': { at: { x: 14, y: 9 }, facing: 'right' },
    'by-gate-handle': { at: { x: 15, y: 10 }, facing: 'left' },
  },
}
