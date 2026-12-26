import type { Save } from '../rules/types'
import type { Room, Thing, Use } from './types'
import { isFriday } from '../rules/calendar'
import { beesAreIn, isPlanted, isRedBoatOut } from '../story/when'
import { allYear, rather } from './saying'
import { tiles } from './types'
import { cat, parts, tram } from './uses'
import { ways } from './ways'

/**
 * The harbour, and Dov's. The sea is at the top. Up the steps on the left is the old quay, with Dov's, Noor's office and the
 * crane. Below it is the long quay: Mags's corner, the chips, the jetty, the pier gates. The sea wall goes off up the right,
 * and the lighthouse is at the end of it.
 */

export const MARKET_OPENS = 16 * 60

/** The night market: Fridays from four, once there are lanterns to hold it under. */
export function isMarketOn(save: Save): boolean {
  return save.fitted['lantern-clips'] !== undefined && isFriday(save.day) && save.minute >= MARKET_OPENS
}

const broken = parts('hatch-catch', 'net-floats', 'fog-bell-pad', 'crane-switch', 'fender-plugs', 'tide-clock-hand', 'lantern-clips', 'salt-shaker-lid', 'queue-post-tops', 'big-wheel-gear', 'lighthouse-door-handle', 'reel-handle')

/** Something to look at. */
const look = (label: string, ...says: string[]): Use => ({ kind: 'look', label, says })

const market: Thing[] = [
  { id: 'honey', at: tiles(19, 20, 3, 2), tap: tiles(19, 19, 3), use: allYear(look('Look at the honey', 'Joyce’s honey, by the jar. There’s a bee on the till, keeping an eye on things.'), rather(beesAreIn, 'Joyce’s honey, by the jar. The label says the staff are on their holidays.')) },
  { id: 'jumpers', at: tiles(26, 20, 3, 2), tap: tiles(26, 19, 3), use: look('Look at the jumpers', '“Knitted in the dark.” That isn’t the style. That’s just when.') },
  { id: 'soup', at: tiles(30, 20, 3, 2), tap: tiles(30, 19, 3), use: look('Look at the soup', 'Mags’s soup, by the mug. It’s very good. Nobody asks where it’s been.') },
  { id: 'odds', at: tiles(34, 20, 3, 2), tap: tiles(34, 19, 3), use: look('Look at the odds and ends', 'Things that were nearly thrown away. You’ve mended two of them. You don’t say so.') },
  { id: 'sharers', at: tiles(31, 22, 2), tap: tiles(31, 21, 2), use: look('Look at the mug', 'One mug of soup, two people. They came separately. They’ve both forgotten to mention it.') },
  { id: 'dancers', at: tiles(36, 22, 2), tap: tiles(36, 21, 2), use: look('Look at the dancers', 'Two people, dancing. The music’s a phone in a bucket. It’s quite a good bucket.') },
].map(stall => ({ ...stall, when: isMarketOn }))

export const harbour: Room = {
  id: 'harbour',
  area: 'harbour',
  name: 'The harbour',
  outside: true,
  width: 48,
  height: 30,
  map: [
    // The sea wall, and the lighthouse beside it.
    '################################################',
    '################################################',
    '################################...#############',
    '################################...#############',
    '################################...#############',
    '################################...#############',
    '################################...#############',
    '################################...#############',
    // The old quay, and the end of the jetty.
    '#.......#.....###.#####==#######...#############',
    '#.................####====######...#############',
    '#.................#####==#######...#############',
    '#................######==#######...#############',
    '#...###################==#######.......#########',
    '#...###################==#######.......#########',
    '#...###################==#######...#############',
    '#...###################==#######...#############',
    '#...###################==#######...#############',
    // The long quay.
    '#.......#.#..#####....#......#.#....############',
    '#............#####..................############',
    '#..............................................#',
    '##.............................................#',
    '#..............................................#',
    '#.............#.......................#........#',
    // The road, and the pavement on the other side of it.
    ':::::::::::::::::::::::::::::::::::::::::::::::#',
    ':::::::::::::::::::::::::::::::::::::::::::::::#',
    ':::::::::::::::::::::::::::::::::::::::::::::::#',
    ':::::::::##::::::::::::::##::::::::::###:::::::#',
    '################################################',
    '################################################',
    '################################################',
  ],
  things: [
    // Mags's corner.
    { id: 'hatch-catch', at: tiles(5, 16, 4), tap: tiles(5, 14, 4, 2), when: save => !isRedBoatOut(save), use: broken['hatch-catch']! },
    { id: 'net-floats', at: tiles(11, 17, 2), tap: tiles(9, 15, 4, 2), use: broken['net-floats']! },
    { id: 'fog-bell-pad', at: tiles(4, 17), tap: tiles(4, 16), use: broken['fog-bell-pad']! },
    // Noor's.
    { id: 'crane-switch', at: tiles(15, 9, 2), tap: tiles(15, 5, 2, 4), use: broken['crane-switch']! },
    { id: 'fender-plugs', at: tiles(9, 12, 6), use: broken['fender-plugs']! },
    { id: 'tide-clock-hand', at: tiles(13, 7), tap: tiles(12, 5, 3, 2), use: broken['tide-clock-hand']! },
    { id: 'lantern-clips', at: tiles(19, 17, 3), tap: [...tiles(20, 14, 3, 3), ...tiles(22, 17)], use: broken['lantern-clips']! },
    // The chips.
    { id: 'salt-shaker-lid', at: tiles(15, 18), tap: tiles(15, 17), use: broken['salt-shaker-lid']! },
    { id: 'queue-post-tops', at: tiles(15, 20, 3), use: broken['queue-post-tops']! },
    { id: 'cat', at: tiles(17, 19), use: cat.cat! },
    { id: 'gull', at: tiles(17, 18), tap: tiles(16, 14, 2, 2), use: look('Look at the gull', 'A gull, on the roof of the chip shop. You’ve both decided not to say anything.') },
    { id: 'menu', at: tiles(16, 18), tap: tiles(16, 17), use: look('Read the menu', 'Chips. Chips and peas. “Peas” has been crossed out, and then so has “and”.') },
    // The gates, and beyond.
    { id: 'big-wheel-gear', at: tiles(45, 18, 2), tap: tiles(45, 16, 2, 2), use: broken['big-wheel-gear']! },
    { id: 'lighthouse-door-handle', at: tiles(37, 11), tap: tiles(37, 10), use: broken['lighthouse-door-handle']!, clearedBy: 'lighthouse-door-handle' },
    { id: 'bench', at: tiles(37, 18, 2), tap: tiles(36, 16, 4, 2), use: { kind: 'bench', bench: 'harbour' } },
    { id: 'tram-stop', at: tiles(11, 22), tap: tiles(10, 20, 3), use: tram['tram-stop']! },
    // To look at.
    {
      id: 'notice',
      at: tiles(11, 7),
      tap: tiles(11, 6),
      use: { ...look('Read the notice', '“HARBOUR CLOSED AFTER DARK. By order.” The full stop has gone right through the paper.'), later: [{ after: 'lens-gear', nextDay: true, says: ['The notice about the dark has gone. There’s a clean square on the wall where it was.'] }] } as Use,
    },
    { id: 'office', at: tiles(10, 7), tap: tiles(10, 6), use: look('Look at the door', 'The harbour office. “Back in four minutes.” The four has been underlined, with a ruler.') },
    {
      id: 'sign',
      at: tiles(4, 22),
      tap: tiles(3, 20, 3, 2),
      use: { ...look('Read the sign', 'Right: the pier, and the lighthouse. Under the lighthouse, somebody’s added “it’s off”.'), later: [{ after: 'lens-gear', nextDay: true, says: ['Right: the pier, and the lighthouse. Somebody’s crossed out “it’s off”. They’ve done it twice.'] }] } as Use,
    },
    { id: 'pots', at: tiles(1, 19, 2), use: look('Look at the lobster pots', 'Lobster pots. Vacant. Somebody’s given one of them a sweep.') },
    { id: 'anchor', at: tiles(23, 20, 2, 2), tap: tiles(23, 19, 2), use: look('Look at the anchor', 'The anchor off the old ferry. The plaque says “DO NOT LIFT”. So people have tried.') },
    { id: 'green-boat', at: tiles(25, 12, 4), tap: tiles(25, 10, 4, 2), use: look('Look at the green boat', 'A green boat called “Nearly”. It’s been nearly ready since last spring.') },
    { id: 'lifebelt', at: tiles(30, 17), tap: tiles(30, 16), use: look('Look at the lifebelt', 'A lifebelt. The book says it’s been borrowed twice, both times by the same duck.') },
    {
      id: 'seat',
      at: tiles(27, 17, 2),
      use: { ...look('Look at the bench', 'A bench, facing the lighthouse. There’s a small plate: “She liked to watch it come on.”'), later: [{ after: 'lens-gear', says: ['“She liked to watch it come on.” Somebody’s polished the plate. The seat’s still warm.'] }] } as Use,
    },
    {
      id: 'telescope',
      at: tiles(33, 2),
      use: { ...look('Look through the telescope', 'It takes old pennies. You can see your own house from here. You’ve left a window open.'), later: [{ after: 'lens-gear', says: ['Boats, a long way out. One of them flashes a lamp. After a bit, the lighthouse comes round.'] }] } as Use,
    },
    { id: 'small-bag', at: tiles(9, 26, 2), use: look('Look at the bicycle', 'A bicycle, with a very small bag tied on. There’s a train timetable in it. It’s been read a lot.') },
    { id: 'old-buoy', at: tiles(25, 26, 2), use: look('Look at the buoy', 'A buoy, retired. It bobbed for thirty years. It’s having a lie down.') },
    { id: 'flower-boat', at: tiles(37, 26, 3), use: allYear(look('Look at the flowers', 'A rowing boat full of geraniums. It sank twice. It’s been no trouble since.'), rather(isPlanted('geraniums', 'bare'), 'A rowing boat. The geraniums are indoors till April. It sank twice. It’s been no trouble since.')) },
    ...market,
  ],
  doors: [
    { at: tiles(-1, 23, 1, 4), tap: tiles(0, 23, 1, 4), name: 'The high street', to: { room: 'street', entrance: 'from-harbour' } },
    // Down between the trees on the other side of the road. The beach comes round this far.
    { at: tiles(30, 27, 2), tap: tiles(30, 28, 2, 2), name: 'The beach', to: { room: 'tideline', entrance: 'from-harbour' } },
    { at: tiles(41, 18, 2), tap: tiles(41, 16, 2, 2), name: 'The pier', to: { room: 'pier', entrance: 'from-harbour' }, shut: ways.pier },
    { at: tiles(6, 7), tap: tiles(6, 6), name: 'Dov’s chandlery', to: { room: 'chandlery', entrance: 'from-harbour' } },
    { at: tiles(37, 11), tap: tiles(37, 10), name: 'The lighthouse', to: { room: 'lighthouse', entrance: 'from-harbour' }, shut: save => save.open.includes('lighthouse') ? null : { says: ['The lighthouse door. No handle, no light.'] } },
  ],
  entrances: {
    'from-street': { at: { x: 1, y: 24 }, facing: 'right' },
    'from-pier': { at: { x: 41, y: 19 }, facing: 'down' },
    'from-chandlery': { at: { x: 6, y: 8 }, facing: 'down' },
    'from-lighthouse': { at: { x: 37, y: 12 }, facing: 'down' },
    'from-beach': { at: { x: 30, y: 26 }, facing: 'up' },
    'off-the-tram': { at: { x: 12, y: 20 }, facing: 'up' },
  },
  spots: {
    // Noor.
    'office': { at: { x: 9, y: 9 }, facing: 'down' },
    'quay': { at: { x: 20, y: 18 }, facing: 'up' },
    // Beside the way on to the jetty, never in it.
    'lanterns': { at: { x: 25, y: 18 }, facing: 'up' },
    'scene-noor-unsigns': { at: { x: 11, y: 9 }, facing: 'up' },
    'by-crane-switch': { at: { x: 14, y: 9 }, facing: 'right' },
    'by-fender-plugs': { at: { x: 8, y: 11 }, facing: 'right' },
    'by-tide-clock-hand': { at: { x: 12, y: 8 }, facing: 'right' },
    'by-lantern-clips': { at: { x: 18, y: 17 }, facing: 'right' },
    // Mags.
    'boat': { at: { x: 9, y: 17 }, facing: 'left' },
    'nets': { at: { x: 11, y: 18 }, facing: 'up' },
    'by-hatch-catch': { at: { x: 9, y: 17 }, facing: 'left' },
    'by-net-floats': { at: { x: 12, y: 18 }, facing: 'up' },
    'by-fog-bell-pad': { at: { x: 5, y: 18 }, facing: 'left' },
    // Kit.
    'chips': { at: { x: 13, y: 19 }, facing: 'down' },
    'by-salt-shaker-lid': { at: { x: 13, y: 19 }, facing: 'right' },
    'by-queue-post-tops': { at: { x: 13, y: 20 }, facing: 'right' },
    // Ines on the sea wall, looking up. Olwen at her gates. Bex, for the door.
    'wall': { at: { x: 32, y: 10 }, facing: 'right' },
    'pier-gate': { at: { x: 43, y: 19 }, facing: 'down' },
    'by-big-wheel-gear': { at: { x: 44, y: 19 }, facing: 'right' },
    'by-lighthouse-door-handle': { at: { x: 38, y: 12 }, facing: 'left' },
  },
}

/** Dov's: the counter is along the back at the right, and the reel takes up most of the left. */
export const chandlery: Room = {
  id: 'chandlery',
  area: 'harbour',
  name: 'Dov’s chandlery',
  outside: false,
  width: 12,
  height: 9,
  map: [
    '###....#####',
    '###.....####',
    '##.....#####',
    '##.....#####',
    '............',
    '............',
    '.........###',
    '.........###',
    '##.....#####',
  ],
  things: [
    { id: 'counter', at: tiles(7, 2, 5, 2), tap: tiles(8, 1, 4), use: { kind: 'counter', seller: 'Dov' } },
    { id: 'reel-handle', at: tiles(0, 0, 3, 2), tap: tiles(0, -2, 3, 2), use: broken['reel-handle']! },
    { id: 'rope', at: tiles(3, -1, 4), tap: tiles(3, -3, 4, 2), use: look('Look at the rope', 'Rope, a pound a yard. The yardstick is thirty-three inches. Somebody’s written “ish” on it.') },
    { id: 'oilskins', at: tiles(0, 3, 2), tap: tiles(0, 2, 2), use: look('Look at the oilskins', 'Oilskins. They’re all yellow, and all still a bit wet. They’ve never been outside.') },
    { id: 'boots', at: tiles(0, 8, 2), use: look('Look at the boots', 'Left boots, forty of them. The sign says “Buy one”. There isn’t a second half to the offer.') },
    { id: 'sheet', at: tiles(9, 6, 3, 2), tap: tiles(9, 5, 3), use: look('Look under the sheet', 'Something big, with a sheet over it. The sheet’s got a price on. The price is for the sheet.') },
    { id: 'stuffed', at: tiles(7, 8, 2), use: look('Look at the glass case', 'Something stuffed. The label’s been changed four times. At the moment it says “Badger?”') },
    { id: 'cat', at: tiles(3, 6), use: cat.cat! },
    { id: 'sorting-tubs', at: tiles(0, 5, 3), use: { kind: 'sorting' } },
  ],
  doors: [{ at: tiles(5, 9), name: 'The harbour', to: { room: 'harbour', entrance: 'from-chandlery' } }],
  entrances: { 'from-harbour': { at: { x: 5, y: 8 }, facing: 'up' } },
  spots: {
    // At the end of the counter, where the flap is up, so you can talk to him over it or round it.
    'counter': { at: { x: 7, y: 1 }, facing: 'down' },
    'by-reel-handle': { at: { x: 3, y: 1 }, facing: 'left' },
  },
}
