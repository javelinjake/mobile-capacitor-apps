import type { Beach } from '../rules/beach'
import type { Room, Thing, Use } from './types'
import { lyingAt } from '../rules/beach'
import { inMonths } from '../story/when'
import { allYear, rather } from './saying'
import { tiles } from './types'
import { cat } from './uses'
import { ways } from './ways'

/**
 * The beach, along from the high street as far as the path up to the harbour, and the sandbank Mags rows you out to. The
 * sea is along the bottom of the one and all the way round the other.
 */

const look = (label: string, ...says: string[]): Use => ({ kind: 'look', label, says })

/** A place where the tide leaves things, by number. Most mornings most of them are only sand. */
function washedUp(beach: Beach, spots: readonly [number, number][]): Thing[] {
  return spots.map(([x, y], spot) => ({
    id: `tide-${spot}`,
    at: tiles(x, y),
    use: { kind: 'washed-up', beach, spot },
    when: save => lyingAt(save, beach, spot) !== null,
  }))
}

/** Along the wet sand, mostly, where the last wave got to. */
const ON_THE_TIDELINE: [number, number][] = [[3, 10], [6, 8], [8, 11], [10, 9], [12, 10], [15, 11], [17, 8], [19, 11], [21, 9], [24, 11], [25, 7], [29, 8], [30, 11], [35, 9]]
const ON_THE_SANDBANK: [number, number][] = [[6, 7], [8, 5], [9, 9], [11, 6], [12, 10], [14, 8], [15, 5], [17, 9], [18, 6], [20, 8], [5, 9]]

const BEACH_WIDE = 42
const bank = '#'.repeat(BEACH_WIDE)
/** Two tiles of rock at the right all the way down, and four of it lower, where it runs out into the sea. */
const sand = `${'~'.repeat(BEACH_WIDE - 2)}##`
const rocky = `${'~'.repeat(BEACH_WIDE - 4)}####`

export const tideline: Room = {
  id: 'tideline',
  area: 'street',
  name: 'The beach',
  outside: true,
  width: BEACH_WIDE,
  height: 18,
  map: [
    ...Array.from({ length: 4 }, () => bank),
    ...Array.from({ length: 5 }, () => sand),
    ...Array.from({ length: 3 }, () => rocky),
    ...Array.from({ length: 6 }, () => bank),
  ],
  things: [
    { id: 'groyne', at: tiles(13, 7, 1, 5), tap: tiles(13, 12, 1, 2), use: look('Look at the groyne', 'A groyne. It stops the beach from wandering off. You can see where the beach has tried.') },
    { id: 'far-groyne', at: tiles(27, 7, 1, 5), tap: tiles(27, 12, 1, 2), use: look('Look at the groyne', 'Another groyne. Between the two of them, they’ve kept nearly all of it.') },
    { id: 'tide-board', at: tiles(5, 4), tap: tiles(5, 3), use: look('Read the board', '“High water: twice a day. Low water: the other times.” That isn’t Noor’s writing.') },
    { id: 'deckchair', at: tiles(9, 5, 2), tap: tiles(9, 4, 2), use: allYear(
      look('Look at the deckchair', 'A deckchair, up. So it can be done. Whoever did it hasn’t left a note.'),
      rather(inMonths('October', 'November', 'December', 'January', 'February', 'March'), 'A deckchair, up, in this weather. Whoever did it couldn’t get it down again.'),
    ) },
    { id: 'old-boat', at: tiles(18, 5, 4), tap: tiles(18, 3, 4, 2), use: look('Look at the old boat', 'What’s left of a boat. It’s mostly gaps. Somebody’s hung a towel on the best rib.') },
    { id: 'stones', at: tiles(23, 5), tap: tiles(23, 4), use: look('Look at the stones', 'Nine stones, one on top of another. You don’t breathe out until you’re past.') },
    { id: 'rock-pool', at: tiles(38, 9, 2), tap: tiles(38, 10, 2), use: look('Look in the rock pool', 'One crab, two shrimps, and a strong feeling that you’ve interrupted.') },
    { id: 'cat', at: tiles(33, 5), use: cat.cat! },
    ...washedUp('tideline', ON_THE_TIDELINE),
  ],
  doors: [
    { at: tiles(-1, 4, 1, 8), tap: tiles(0, 4, 1, 8), name: 'The high street', to: { room: 'street', entrance: 'from-beach' } },
    { at: tiles(36, 3, 2), tap: tiles(36, 1, 2, 2), name: 'The harbour', to: { room: 'harbour', entrance: 'from-beach' }, shut: ways.harbour },
    { at: tiles(31, 12, 3), tap: tiles(31, 11, 3), name: 'Mags’s dinghy', to: { room: 'sandbank', entrance: 'from-beach' }, shut: ways.sandbank },
  ],
  entrances: {
    'from-street': { at: { x: 1, y: 6 }, facing: 'right' },
    'from-harbour': { at: { x: 36, y: 5 }, facing: 'down' },
    'from-sandbank': { at: { x: 32, y: 10 }, facing: 'up' },
  },
  spots: {},
}

export const sandbank: Room = {
  id: 'sandbank',
  area: 'harbour',
  name: 'The sandbank',
  outside: true,
  width: 26,
  height: 17,
  map: [
    '##########################',
    '##########################',
    '##########################',
    '##########################',
    '#########~~~~~~~##########',
    '######~~~~~~~~~~~~~#######',
    '#####~~~~~~~~~~~~~~~~#####',
    '####~~~~~~~~~~~~~~~~~~####',
    '####~~~~~~~~~~~~~~~~~~####',
    '#####~~~~~~~~~~~~~~~~#####',
    '#######~~~~~~~~~~~~#######',
    '##########~~~~~###########',
    '##########################',
    '##########################',
    '##########################',
    '##########################',
    '##########################',
  ],
  things: [
    { id: 'old-pier', at: tiles(19, 5, 2), tap: tiles(19, 3, 3, 2), use: look('Look at the posts', 'Four posts, where the pier used to end. There’s a hook on one of them, for a hat.') },
    { id: 'the-village', at: tiles(11, 3, 4), tap: tiles(8, 0, 10, 3), use: look('Look back at the village', 'That’s all of it. You could cover it with your thumb. You do, for a second, and then you put it back.') },
    { id: 'seals', at: tiles(3, 6, 2), tap: tiles(1, 5, 4, 2), use: look('Look at the seals', 'Three seals. They’ve had a look at you, and agreed to say no more about it.') },
    { id: 'flag', at: tiles(13, 7), tap: tiles(13, 5, 1, 2), use: look('Look at the flag', 'A flag on a stick, and a sandwich tin. It says “THIS IS MINE. MAGS.” It doesn’t say which.') },
    { id: 'mags', at: tiles(12, 12), tap: tiles(12, 11), use: look('Look at Mags', 'She’s got her feet up. “TAKE YOUR TIME!” she says. “NOT TOO MUCH! IT’S A SANDBANK!”') },
    ...washedUp('sandbank', ON_THE_SANDBANK),
  ],
  doors: [
    { at: tiles(13, 12, 2), tap: tiles(13, 13, 2), name: 'The boat back', to: { room: 'tideline', entrance: 'from-sandbank' } },
  ],
  entrances: { 'from-beach': { at: { x: 13, y: 10 }, facing: 'up' } },
  spots: {},
}
