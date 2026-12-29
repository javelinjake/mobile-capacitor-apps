import type { Room } from './types'
import { look } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

/**
 * Pat's: the counter in the middle, every parcel in the village in one pile at the left of it, and the kettle in the
 * back at the right. You can go round the left end of the counter. Nobody minds.
 */
export const postOffice: Room = {
  id: 'post-office',
  area: 'street',
  name: 'The post office',
  outside: false,
  width: 12,
  height: 9,
  map: [
    '##..........',
    '............',
    '.........###',
    '.........#.#',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
  things: [
    { id: 'counter', at: tiles(3, 2, 3, 2), use: { kind: 'counter', seller: 'Pat' } },
    { id: 'parcel-scale-feet', at: tiles(6, 2, 3, 2), use: parts('parcel-scale-feet')['parcel-scale-feet']! },
    // On a flat one. It has been signed for.
    { id: 'cat', at: tiles(1, 2), tap: tiles(0, -2, 3, 2), use: cat.cat! },
    {
      id: 'pile',
      at: [...tiles(0, 1, 2), ...tiles(0, 2)],
      tap: tiles(0, 0, 2),
      use: look('Look at the parcels', 'Parcels, in a pile. The pile leans. So does everybody who walks past it.', { 'parcel-scale-feet': { nextDay: 'Parcels, all weighed. The pile’s so straight you could hang a picture by it.' } }),
    },
    { id: 'clock', at: tiles(3, -1), tap: tiles(3, -4, 1, 3), use: look('Look at the clock', 'The clock’s ten minutes fast. The post has never once been late, and now you know how.') },
    {
      id: 'pigeonholes',
      at: tiles(5, -1, 4),
      tap: tiles(4, -4, 7, 3),
      use: look('Look at the pigeonholes', 'A pigeonhole for everybody. The top one’s got no name on it, and it’s the only one that’s full.', { 'walking-stick-foot': 'The top pigeonhole’s got a name on it now. It’s empty. She came and got them all.' }),
    },
    {
      id: 'kettle',
      at: tiles(10, 0, 2),
      tap: tiles(10, -2, 2, 2),
      use: look('Look at the kettle', 'The kettle’s on. There are two cups out. There’s only one of Pat.', { 'walking-stick-foot': 'The kettle’s on. There are two cups out, and they’re both warm.' }),
    },
    { id: 'marrow-cup', at: tiles(9, -1), tap: tiles(9, -3, 2, 2), use: look('Look at the cup', 'Fitz’s cup, for the best marrow. There’s string in it, and some of the good compost.'), when: save => save.seen.includes('fitz-cup') },
    {
      id: 'armchair',
      at: tiles(11, 3),
      tap: tiles(9, 2, 3),
      use: look('Look at the armchair', 'An armchair, by the kettle. Nobody ever sits in it. Somebody dusts it, though.', { 'walking-stick-foot': 'The armchair. Nobody has to dust it now. There’s a very good dent in it.' }),
    },
    { id: 'pen', at: tiles(0, 4, 2, 2), use: look('Look at the pen', 'A pen, on a chain. Nobody’s ever taken the pen. Somebody did once take the chain.') },
    {
      id: 'postcards',
      at: tiles(2, 7, 1, 2),
      tap: tiles(2, 6),
      use: look('Look at the postcards', 'Postcards of the village. The one with the lighthouse lit up says “old stock”.', { 'lens-gear': { nextDay: 'The one with the lighthouse lit up has sold out. “Old stock” has been crossed off.' } }),
    },
    { id: 'sacks', at: tiles(10, 7, 2, 2), use: look('Look at the sacks', 'Two sacks of post, for the hill and the pier. They lean on each other. It’s sweet, really.') },
    {
      id: 'harbour-sack',
      at: tiles(9, 8),
      use: look('Look at the sack', 'The post for the harbour. It’s been ready to go since the tram stopped.'),
      when: save => save.fitted['tram-lever'] === undefined,
    },
  ],
  counters: tiles(3, 2, 6, 2),
  doors: [{ at: tiles(5, 9), name: 'The high street', to: { room: 'street', entrance: 'from-post-office' } }],
  entrances: { 'from-street': { at: { x: 5, y: 8 }, facing: 'up' } },
  spots: {
    'counter': { at: { x: 5, y: 1 }, facing: 'down' },
    // There is always one more to look for, and one more to put away.
    'at-the-pile': { at: { x: 3, y: 1 }, facing: 'left' },
    'at-the-pigeonholes': { at: { x: 7, y: 1 }, facing: 'up' },
    // In the armchair. It has been kept for somebody.
    'kettle': { at: { x: 10, y: 3 }, facing: 'down' },
    // One along from it, or all you see of Pat is a hat with a tray on.
    'by-parcel-scale-feet': { at: { x: 6, y: 1 }, facing: 'right' },
    // Well up the room: what they say is along the bottom of the screen, and would cover them.
    'scene-coming-down': { at: { x: 4, y: 4 }, facing: 'right' },
    'scene-coming-down-2': { at: { x: 6, y: 4 }, facing: 'left' },
  },
}
