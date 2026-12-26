import type { Save } from '../../rules/types'
import type { Room, Stay, Thing } from '../types'
import type { VillagePlaces } from './types'
import { pitchToday } from '../../rules/stall'
import { isPlanted, weatherIs } from '../../story/when'
import { allYear, look, rather } from '../saying'
import { tiles } from '../types'
import { cat, parts } from '../uses'

/**
 * Much Rattling, under its viaduct: the lane with the railcar at one end and the foot of the arches at the other, the tea
 * room, and the clock tower with its side cut away.
 */

const broken = parts('cup-rail-caps', 'teapot-lid-ring', 'window-wedges', 'drum-foot', 'lamp-post-collar', 'shop-sign-hook', 'ear-trumpet', 'bell-rope-guide', 'drumstick-tips', 'bell-clapper-collar', 'viaduct-pads')

const see = (id: string, at: Thing['at'], tap: Thing['at'], ...words: Parameters<typeof look>): Thing => ({ id, at, tap, use: look(...words) })

const hasTable = (save: Save) => save.rewards.includes('lane-stall')

const lane: Room = {
  id: 'much-rattling',
  area: 'much-rattling',
  name: 'The lane',
  outside: true,
  width: 40,
  height: 24,
  map: [
    ...Array.from({ length: 6 }, () => '#'.repeat(40)),
    // The platform, and the lane. Nobody can stand behind the lamp post between them. You could not see them if they did.
    ...Array.from({ length: 2 }, () => `#${'='.repeat(9)}#${':'.repeat(28)}#`),
    ...Array.from({ length: 3 }, () => `#${':'.repeat(38)}#`),
    // A wall, with two flights of steps down through it.
    ...Array.from({ length: 2 }, () => `${'#'.repeat(8)}::${'#'.repeat(20)}::${'#'.repeat(8)}`),
    `#${','.repeat(7)}::${','.repeat(20)}::${','.repeat(7)}#`,
    ...Array.from({ length: 4 }, () => `#${','.repeat(38)}#`),
    // The brook, and two planks over it.
    ...Array.from({ length: 2 }, () => `${'#'.repeat(18)}==${'#'.repeat(20)}`),
    ...Array.from({ length: 2 }, () => `${'#'.repeat(6)}${','.repeat(28)}${'#'.repeat(6)}`),
    ...Array.from({ length: 2 }, () => '#'.repeat(40)),
  ],
  things: [
    // The end of the line, or the middle of it, if you are a sheep.
    { id: 'railcar', at: tiles(2, 5, 6), tap: tiles(2, 3, 6, 2), use: { kind: 'railcar' } },
    see('name', tiles(9, 5), tiles(9, 3, 1, 2), 'Read the sign', 'MUCH RATTLING. The screws in it were done up this morning. And yesterday morning.', { 'viaduct-pads': { nextDay: 'MUCH RATTLING. Somebody’s stuck a note under it. “We’ll think of something.”' } }),
    see('notices', tiles(11, 5), tiles(11, 4), 'Read the notices', 'VILLAGE MEETING. One: the noise. Two: what? Three: the noise.', { 'viaduct-pads': { nextDay: 'VILLAGE MEETING. One: the quiet. Two: what quiet? Three: listen.' } }),
    { id: 'lamp-post-collar', at: tiles(10, 8), tap: tiles(10, 6, 1, 2), use: broken['lamp-post-collar']! },
    // The tea room.
    see('milk', tiles(13, 5), [], 'Look at the milk', 'Six milk bottles on the step, all wearing socks. They used to play a tune at five past.', { 'viaduct-pads': { nextDay: 'Six milk bottles on the step. They’ve got their socks off.' } }),
    {
      id: 'window-box',
      at: tiles(17, 5),
      tap: tiles(16, 3, 2, 2),
      use: allYear(
        look('Look at the window box', 'Geraniums, tied in with string. Each one has a little bow.', { 'viaduct-pads': { nextDay: 'The window box. Nobody’s taken the bows off. They look nice.' } }),
        rather(isPlanted('geraniums', 'bare'), 'Five sticks, where the geraniums were. They’re still tied in. Each one has a little bow.'),
      ),
    },
    { id: 'shop-sign-hook', at: tiles(18, 5), tap: tiles(18, 1, 1, 4), use: broken['shop-sign-hook']! },
    // The step of the clock tower, which is Bea’s.
    { id: 'drumstick-tips', at: tiles(20, 6), use: broken['drumstick-tips']! },
    { id: 'drum-foot', at: tiles(21, 6), use: broken['drum-foot']! },
    see('clock', tiles(26, 5), [...tiles(22, -4, 5, 8)], 'Look at the clock', 'The clock says it’s right. It’s got eighty-eight turns of string in it, and a man who counts them.', { 'viaduct-pads': 'The clock. People keep stopping under it at a minute to, and looking at their feet.' }),
    // Under the arches.
    { id: 'bench', at: tiles(29, 5, 3), tap: tiles(29, 4, 3), use: { kind: 'bench', bench: 'much-rattling' } },
    see('arches', tiles(33, 5), tiles(32, 0, 1, 5), 'Look at the viaduct', 'Twenty-two arches. Somebody’s chalked a number on each of them. There are two elevens.', { 'viaduct-pads': { nextDay: 'Twenty-two arches. There’s a wren in number eleven. The other number eleven.' } }),
    see('good-lamp', tiles(28, 8), tiles(28, 6, 1, 2), 'Look at the lamp post', 'The other lamp post. It’s never nodded at anybody. It’s a bit shy.'),
    { id: 'viaduct-pads', at: tiles(34, 5, 2), tap: tiles(34, 1, 2, 4), use: broken['viaduct-pads']! },
    see('handcart', tiles(36, 9, 2), tiles(36, 8, 2), 'Look at the handcart', 'A handcart, with a book under the wheel to stop it. The book’s called “How to Keep Still”.', { 'viaduct-pads': { nextDay: 'A handcart. Somebody’s taken the book back, and got as far as chapter two.' } }),
    // Yours, once you have earned it.
    { id: 'stall', at: tiles(14, 9, 3), tap: tiles(14, 7, 3, 2), use: { kind: 'stall', village: 'much-rattling' }, when: hasTable },
    // Down the steps.
    see('gnome', tiles(4, 14), [], 'Look at the gnome', 'A gnome, facing the wall. He was facing the road this morning. He’ll be back round by Thursday.', { 'viaduct-pads': { nextDay: 'A gnome, facing the road. He’s stopped. He looks as if he’s just thought of something.' } }),
    {
      id: 'washing',
      at: tiles(12, 14, 6),
      tap: tiles(12, 13, 6),
      use: allYear(
        look('Look at the washing', 'Five pegs to a sock. It isn’t a windy village.', { 'viaduct-pads': { nextDay: 'One peg to a sock. People have been over to look at it.' } }),
        rather(weatherIs('wind'), 'Five pegs to a sock. There’s a proper wind today, and not one of them’s noticed.'),
      ),
    },
    see('pond', tiles(23, 14, 6, 3), [], 'Look at the pond', 'A pond. On the hour, it gets rings on it, from the outside in. The duck goes up and down.', { 'viaduct-pads': { nextDay: 'A pond, as flat as a plate. The duck’s going round it slowly, looking for the bumps.' } }),
    see('brook', [...tiles(1, 18, 17, 2), ...tiles(20, 18, 19, 2)], [], 'Look at the brook', 'A brook. It’s the only thing here that was always going to make a noise.'),
    see('seat', tiles(22, 20, 3), [], 'Look at the seat', 'A seat, at the quiet end of the village. The quiet end’s about a yard wide.', { 'viaduct-pads': { nextDay: 'A seat, at the quiet end of the village. The quiet end goes all the way to the other end now.' } }),
    see('sheep', tiles(9, 21, 2), tiles(9, 20, 2), 'Look at the sheep', 'A sheep. She looks up when a train goes over, and counts it.'),
    { id: 'cat', at: tiles(28, 20), tap: tiles(28, 19), use: cat.cat! },
  ],
  doors: [
    { at: tiles(15, 5), tap: tiles(15, 3, 1, 2), name: 'The tea room', to: { room: 'tea-room', entrance: 'from-much-rattling' } },
    { at: tiles(24, 5), tap: tiles(24, 3, 1, 2), name: 'The clock tower', to: { room: 'clock-tower', entrance: 'from-much-rattling' } },
  ],
  entrances: {
    'off-the-railcar': { at: { x: 5, y: 6 }, facing: 'down' },
    'from-tea-room': { at: { x: 15, y: 6 }, facing: 'down' },
    'from-clock-tower': { at: { x: 24, y: 6 }, facing: 'down' },
  },
  spots: {
    'step': { at: { x: 22, y: 6 }, facing: 'down' },
    'sweeping': { at: { x: 13, y: 7 }, facing: 'down' },
    'table': { at: { x: 15, y: 8 }, facing: 'down' },
    'seat': { at: { x: 21, y: 20 }, facing: 'up' },
    'by-drum-foot': { at: { x: 22, y: 6 }, facing: 'left' },
    'by-lamp-post-collar': { at: { x: 11, y: 8 }, facing: 'left' },
    'by-shop-sign-hook': { at: { x: 19, y: 6 }, facing: 'left' },
    // Beside them, and never in front: whoever has brought the tips has to be able to get at the sticks.
    'by-drumstick-tips': { at: { x: 19, y: 7 }, facing: 'right' },
    'by-viaduct-pads': { at: { x: 33, y: 6 }, facing: 'right' },
    'by-viaduct-pads-2': { at: { x: 36, y: 6 }, facing: 'left' },
    // On to the platform to meet you, and near enough to shout.
    'scene-arriving-much-rattling': { at: { x: 9, y: 7 }, facing: 'left' },
    'scene-that-was-it': { at: { x: 22, y: 6 }, facing: 'down' },
    'scene-that-was-it-2': { at: { x: 23, y: 8 }, facing: 'up' },
    'scene-much-rattling-mended': { at: { x: 24, y: 8 }, facing: 'up' },
    'scene-much-rattling-mended-2': { at: { x: 22, y: 7 }, facing: 'up' },
    'scene-much-rattling-mended-3': { at: { x: 26, y: 8 }, facing: 'up' },
  },
}

const teaRoom: Room = {
  id: 'tea-room',
  area: 'much-rattling',
  name: 'The tea room',
  outside: false,
  width: 14,
  height: 9,
  map: [
    '##..........##',
    // Two boxes of tea behind the teapot, where whoever stood there would be behind it as well.
    '........##....',
    '.....##.......',
    '.....##.......',
    ...Array.from({ length: 5 }, () => '..............'),
  ],
  things: [
    { id: 'cup-rail-caps', at: tiles(7, 0, 4), tap: tiles(7, -4, 4, 4), use: broken['cup-rail-caps']! },
    { id: 'teapot-lid-ring', at: tiles(8, 2, 2, 2), use: broken['teapot-lid-ring']! },
    see('rock-cakes', tiles(10, 2, 1, 2), [], 'Look at the rock cakes', 'Rock cakes, under a dome. They’re the only cake that’s never moved.'),
    see('stove', tiles(5, 0, 2), tiles(5, -4, 2, 4), 'Look at the stove', 'A stove, with four kettles on it. They take turns.', { 'viaduct-pads': { nextDay: 'A stove, with four kettles on it. You can tell them apart now. That one’s a bit sharp.' } }),
    see('board', tiles(2, 0, 2), tiles(2, -4, 2, 4), 'Read the board', 'TEA. TEA! And at the bottom, very small: rock cakes.', { 'viaduct-pads': { nextDay: 'Tea. It’s been rubbed out and written smaller.' } }),
    see('dresser', [...tiles(12, 0, 2), ...tiles(11, 0)], tiles(11, -4, 3, 4), 'Look at the dresser', 'A dresser full of plates. Every plate’s got a seat belt.', { 'viaduct-pads': { nextDay: 'A dresser full of plates. One of them’s had its belt undone. Just the one, to see.' } }),
    see('window', tiles(0, 0, 2), tiles(0, -4, 2, 4), 'Look out of the window', 'The lane, and a brick leg as wide as a bus. There’s a good view of the brick.'),
    see('teacup', tiles(1, 3, 2), [], 'Look at the teacup', 'A teacup, on its way across the table. It’ll be at the edge by four. Hilda turns it round.', { 'viaduct-pads': 'A teacup, in the middle of the table. It’s staying where it was put. It looks surprised.' }),
    see('homework', tiles(1, 6, 2), [], 'Look at the homework', 'Bea’s homework, in very wobbly writing. At the top it says “it was the train”.', { 'viaduct-pads': { nextDay: 'Bea’s homework, in very wobbly writing. She says it’s a style.' } }),
    see('hats', tiles(12, 6), tiles(12, 5), 'Look at the hats', 'Four hats and a colander. The colander’s for if you’re sitting under the shelf.', { 'viaduct-pads': { nextDay: 'Four hats. The colander’s gone back to being a colander.' } }),
    see('barometer', tiles(13, 3), tiles(13, 2), 'Look at the barometer', 'A barometer. The needle goes all the way round once an hour. It thinks it’s a clock.', { 'viaduct-pads': { nextDay: 'A barometer. It says “Fair”. It’s been wanting to say so for years.' } }),
  ],
  doors: [{ at: tiles(7, 9), name: 'The lane', to: { room: 'much-rattling', entrance: 'from-tea-room' } }],
  entrances: { 'from-much-rattling': { at: { x: 7, y: 8 }, facing: 'up' } },
  spots: {
    'counter': { at: { x: 7, y: 1 }, facing: 'down' },
    'homework': { at: { x: 3, y: 6 }, facing: 'left' },
    'tea': { at: { x: 3, y: 3 }, facing: 'left' },
    'by-cup-rail-caps': { at: { x: 10, y: 1 }, facing: 'up' },
    'by-teapot-lid-ring': { at: { x: 7, y: 1 }, facing: 'down' },
  },
}

const clockTower: Room = {
  id: 'clock-tower',
  area: 'much-rattling',
  name: 'The clock tower',
  outside: false,
  width: 14,
  height: 23,
  map: [
    ...Array.from({ length: 6 }, () => '#'.repeat(14)),
    // The bell.
    ...Array.from({ length: 2 }, () => '#............#'),
    ...Array.from({ length: 5 }, () => '##..##########'),
    // The clock room, with room to get by while Cyril’s winding.
    ...Array.from({ length: 2 }, () => '#............#'),
    ...Array.from({ length: 5 }, () => '##########..##'),
    // The bottom of the stairs.
    ...Array.from({ length: 2 }, () => '#............#'),
    '#'.repeat(14),
  ],
  things: [
    { id: 'bell-clapper-collar', at: tiles(6, 5, 3), tap: tiles(5, 1, 5, 4), use: broken['bell-clapper-collar']! },
    see('pigeons', tiles(10, 5, 2), tiles(10, 4, 2), 'Look at the pigeons', 'Two pigeons. They’ve been nodding for so long that they agree with everything.', { 'viaduct-pads': { nextDay: 'Two pigeons. They’re still nodding. It turns out that’s just pigeons.' } }),
    see('louvres', tiles(4, 5), tiles(4, 1, 1, 4), 'Look out through the slats', 'The railway, right there, on a level with you. You could shake hands with the driver.'),
    { id: 'window-wedges', at: tiles(4, 12, 2), tap: tiles(4, 9, 2, 3), use: broken['window-wedges']! },
    see('works', tiles(6, 12, 3), tiles(6, 9, 3, 3), 'Look at the works', 'The works. Every wheel’s been polished by somebody who talks to them.', { 'viaduct-pads': { nextDay: 'The works. You can hear it tick. It’s got a very slight lisp.' } }),
    { id: 'ear-trumpet', at: tiles(9, 12), tap: tiles(9, 11), use: broken['ear-trumpet']! },
    see('calendar', tiles(12, 12), tiles(11, 10, 2, 2), 'Look at the calendar', 'A calendar, with a tick for every morning. There are forty of them on the one nail.'),
    { id: 'bell-rope-guide', at: tiles(5, 19), tap: tiles(5, 15, 1, 4), use: broken['bell-rope-guide']! },
    see('weights', tiles(3, 19), tiles(3, 15, 1, 4), 'Look at the weights', 'Two stone weights on chains. They take all day to come down, and Cyril all morning to go up.'),
    see('boots', tiles(7, 19), [], 'Look at the boots', 'Cyril’s boots. One’s walked a bit further than the other. They set off together.', { 'viaduct-pads': { nextDay: 'Cyril’s boots, side by side. They’ve both stayed in.' } }),
    see('photograph', tiles(8, 19), tiles(8, 17, 1, 2), 'Look at the photograph', 'A photograph of a man winding a clock. He’s got a hand to his ear. It’s Cyril’s dad.', { 'viaduct-pads': { nextDay: 'A photograph of a man winding a clock. Somebody’s left the door open, so he can hear.' } }),
  ],
  doors: [{ at: tiles(0, 20), tap: tiles(0, 18, 1, 2), name: 'The lane', to: { room: 'much-rattling', entrance: 'from-clock-tower' } }],
  entrances: { 'from-much-rattling': { at: { x: 1, y: 20 }, facing: 'right' } },
  spots: {
    'works': { at: { x: 7, y: 13 }, facing: 'up' },
    'by-window-wedges': { at: { x: 6, y: 13 }, facing: 'left' },
    'by-ear-trumpet': { at: { x: 8, y: 13 }, facing: 'right' },
    'by-bell-rope-guide': { at: { x: 6, y: 20 }, facing: 'left' },
    'by-bell-clapper-collar': { at: { x: 9, y: 6 }, facing: 'left' },
    'by-bell-clapper-collar-2': { at: { x: 5, y: 6 }, facing: 'right' },
  },
}

const at = (hour: number) => hour * 60
/** Your table has its day, and Hilda is on it before you are. */
const isTableDay = (save: Save) => pitchToday(save)?.area === 'much-rattling'
const isTableOver = (save: Save) => save.minute >= pitchToday(save)!.closes

const people: Record<'Hilda' | 'Cyril' | 'Bea', Stay[]> = {
  Hilda: [
    { from: 0, room: 'tea-room', spot: 'counter' },
    { from: at(10), room: 'much-rattling', spot: 'table', when: save => isTableDay(save) && !isTableOver(save) },
    { from: at(18), room: 'much-rattling', spot: 'sweeping' },
    { from: at(20), room: 'tea-room', spot: 'counter' },
  ],
  Cyril: [
    { from: 0, room: 'clock-tower', spot: 'works' },
    { from: at(15), room: 'tea-room', spot: 'tea' },
    { from: at(16.5), room: 'clock-tower', spot: 'works' },
    { from: at(19), room: 'much-rattling', spot: 'seat' },
  ],
  Bea: [
    { from: 0, room: 'much-rattling', spot: 'step' },
    { from: at(12), room: 'tea-room', spot: 'homework' },
    { from: at(14), room: 'much-rattling', spot: 'step' },
    { from: at(20), room: 'tea-room', spot: 'homework' },
  ],
}

export const muchRattling = {
  rooms: { 'much-rattling': lane, 'tea-room': teaRoom, 'clock-tower': clockTower },
  people,
} satisfies VillagePlaces
