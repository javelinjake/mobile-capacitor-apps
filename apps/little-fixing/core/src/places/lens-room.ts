import type { Room } from './types'
import { weatherIs } from '../story/when'
import { allYear, look, rather } from './saying'
import { tiles } from './types'
import { parts } from './uses'

/** The top of the tower: glass all the way round, and the lens in the middle on the ring its gear fills in. */
export const lensRoom: Room = {
  id: 'lens-room',
  area: 'lighthouse',
  name: 'The lens room',
  outside: false,
  width: 13,
  height: 9,
  map: [
    '###.......###',
    '##.........##',
    '#...........#',
    '#...........#',
    '....#####....',
    '....#####....',
    '....#####....',
    '#...........#',
    '###.......###',
  ],
  things: [
    { id: 'lens-gear', at: tiles(4, 4, 5, 3), tap: tiles(4, 0, 5, 4), use: parts('lens-gear')['lens-gear']! },
    { id: 'old-gear', at: tiles(1, 3), use: look('Look at the bits', 'Forty-one bits of an old gear, in order of size. Somebody swept them up. They couldn’t throw them out.') },
    { id: 'telescope', at: tiles(11, 3), tap: tiles(11, 2), use: look('Look at the telescope', 'A brass telescope, pointing at the hill. There’s a dome up there. It’s got one pointing back.') },
    { id: 'sea', at: tiles(3, -1, 3), tap: tiles(3, -4, 3, 3), use: allYear(look('Look out at the sea', 'The sea. It goes all the way along, and then there’s some more behind it.', { 'lens-gear': 'Lights, a long way out. One of them blinks. The big light goes over it, as if to say hello.' }), rather(weatherIs('fog'), 'The sea’s down there. You can hear it. There’s just a lot of cloud sitting on it.')) },
    { id: 'village', at: tiles(7, -1, 3), tap: tiles(7, -4, 3, 3), use: look('Look down at the village', 'The whole village, about as big as your hand. You can see your own window.', { 'lens-gear': 'Your own window. The light goes over it, and then it goes over everybody else’s.' }) },
  ],
  doors: [{ at: tiles(6, 9), name: 'The stairs', to: { room: 'lighthouse', entrance: 'from-lens-room' } }],
  entrances: { 'from-lighthouse': { at: { x: 6, y: 8 }, facing: 'up' } },
  spots: {
    'by-lens-gear': { at: { x: 3, y: 6 }, facing: 'right' },
    'scene-the-dark-lens': { at: { x: 2, y: 4 }, facing: 'right' },
    'scene-the-light': { at: { x: 9, y: 7 }, facing: 'up' },
    'scene-the-light-2': { at: { x: 8, y: 7 }, facing: 'up' },
    'scene-the-light-3': { at: { x: 4, y: 7 }, facing: 'up' },
  },
}
