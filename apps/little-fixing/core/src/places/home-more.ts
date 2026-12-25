import type { Save } from '../rules/types'
import type { Room } from './types'
import { tiles } from './types'
import { cat } from './uses'

/** The bathroom, across the landing, and the garage on the end of the house. */

export const bathroom: Room = {
  id: 'bathroom',
  area: 'home',
  name: 'The bathroom',
  outside: false,
  width: 8,
  height: 6,
  map: [
    '########',
    '####....',
    '........',
    '........',
    '.......#',
    '#......#',
  ],
  things: [
    { id: 'shower-bracket', at: tiles(0, 0, 4, 2), tap: tiles(0, -3, 4, 3), use: { kind: 'part', part: 'shower-bracket' } },
    {
      id: 'mirror',
      at: tiles(5, 0),
      tap: tiles(5, -3, 1, 3),
      use: { kind: 'look', label: 'Look in the mirror', says: ['It’s steamed up. There’s a hat in there, and probably you.'] },
    },
    { id: 'toilet', at: tiles(6, 0, 2), tap: tiles(6, -1, 2), use: { kind: 'look', label: 'Look at the toilet', says: ['It works. You check anyway. In this village you get into the habit.'] } },
    { id: 'fern', at: tiles(7, 4, 1, 2), tap: tiles(7, 3), use: { kind: 'look', label: 'Look at the fern', says: ['The fern. It moved in for a week, and now it has the best room in the house.'] } },
    {
      id: 'laundry',
      at: tiles(0, 5),
      tap: tiles(0, 4),
      use: {
        kind: 'look',
        label: 'Look at the washing',
        says: ['Nine wet towels. That’s how many it takes when a shower points at the floor.'],
        later: [{ after: 'shower-bracket', nextDay: true, says: ['One towel. It’s nearly dry. Bex has stood and looked at it twice.'] }],
      },
    },
  ],
  doors: [{ at: tiles(4, 6), name: 'Your bedroom', to: { room: 'bedroom', entrance: 'from-bathroom' } }],
  entrances: { 'from-bedroom': { at: { x: 4, y: 5 }, facing: 'up' } },
  spots: { 'by-shower-bracket': { at: { x: 5, y: 2 }, facing: 'left' } },
}

/** Your printers are down here from the day you buy it until the day you buy the shop. */
const isYourWorkshop = (save: Save) => save.place === 'garage'

export const garage: Room = {
  id: 'garage',
  area: 'home',
  name: 'The garage',
  outside: false,
  width: 12,
  height: 9,
  map: [
    '############',
    '............',
    '............',
    '......######',
    '####..######',
    '####..######',
    '####........',
    '##.........#',
    '##........##',
  ],
  things: [
    { id: 'printer-0', at: tiles(6, 0, 3), tap: tiles(6, -2, 3, 2), use: { kind: 'printer', slot: 0 }, when: isYourWorkshop },
    { id: 'printer-1', at: tiles(9, 0, 3), tap: tiles(9, -2, 3, 2), use: { kind: 'printer', slot: 1 }, when: isYourWorkshop },
    { id: 'printer-2', at: tiles(6, 4, 3, 2), tap: tiles(6, 3, 3), use: { kind: 'printer', slot: 2 }, when: isYourWorkshop },
    { id: 'printer-3', at: tiles(9, 4, 3, 2), tap: tiles(9, 3, 3), use: { kind: 'printer', slot: 3 }, when: isYourWorkshop },
    { id: 'shelf', at: tiles(4, 0, 2), tap: tiles(4, -1, 2), use: { kind: 'shelf' }, when: isYourWorkshop },
    { id: 'cat', at: tiles(2, 3), use: cat.cat! },
    {
      id: 'car',
      at: tiles(0, 4, 4, 3),
      use: { kind: 'look', label: 'Look at the car', says: ['A car, under a cover. The garden fence went up after it went in. Nobody has said so out loud.'] },
    },
    {
      id: 'projects',
      at: tiles(1, 0, 3),
      tap: tiles(1, -3, 3, 3),
      use: { kind: 'look', label: 'Look at Bex’s projects', says: ['Most of a canoe, some of a kite and three legs of a chair. Bex says they’re all nearly done.'] },
    },
    { id: 'spider', at: tiles(0, 0), tap: tiles(0, -3, 1, 3), use: { kind: 'look', label: 'Look at the spider', says: ['The spider was here first. It has finished more in this garage than Bex has.'] } },
    { id: 'boxes', at: tiles(10, 8, 2), tap: tiles(11, 7), use: { kind: 'look', label: 'Look at the boxes', says: ['Two boxes. One says MISC. The other one says MORE MISC, and it’s underlined.'] } },
    {
      id: 'seedlings',
      at: tiles(6, 5, 6),
      tap: tiles(6, 3, 6, 2),
      use: { kind: 'look', label: 'Look at the seed trays', says: ['Seed trays, end to end. These benches were empty for about a minute.'] },
      when: save => !isYourWorkshop(save),
    },
    { id: 'tyres', at: tiles(0, 8, 2), tap: tiles(0, 7, 2), use: { kind: 'look', label: 'Look at the tyre', says: ['The car’s other wheel. It’s a flower bed now. It seems happier.'] } },
  ],
  doors: [{ at: tiles(5, 9, 2), name: 'The garden', to: { room: 'garden', entrance: 'from-garage' } }],
  entrances: { 'from-garden': { at: { x: 5, y: 8 }, facing: 'up' } },
  spots: {},
}
