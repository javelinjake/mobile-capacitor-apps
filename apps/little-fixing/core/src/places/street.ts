import type { Save } from '../rules/types'
import type { Door, Room, Thing, Use } from './types'
import { isCardDay } from '../rules/notice-board'
import { pitchToday } from '../rules/stall'
import { hasGotRound, isPlanted, tooColdToSitOut } from '../story/when'
import { allYear, rather } from './saying'
import { tiles } from './types'
import { cat } from './uses'
import { ways } from './ways'

/**
 * The high street, from the garden at the left to the harbour at the right. The row of buildings along the top, the
 * pavement, the road with the rails in it, then the promenade, the railings and the beach.
 */

const WIDE = 44

const wall = '#'.repeat(WIDE)
const paved = '.'.repeat(WIDE)
/** Up between the post office and Pat's greenhouse, to the allotments. */
const lane = `${'#'.repeat(6)}::${'#'.repeat(WIDE - 8)}`
/** The same, and Len's garden path. */
const laneAndPath = `${'#'.repeat(6)}::${'#'.repeat(10)}:${'#'.repeat(WIDE - 19)}`
/** Down through the railings to a bit of beach. */
const steps = `${'#'.repeat(9)}::${'#'.repeat(WIDE - 11)}`
const beach = `${'#'.repeat(8)}::::::${'#'.repeat(WIDE - 14)}`

const look = (label: string, ...says: string[]): Use => ({ kind: 'look', label, says })

const patsFlowers = allYear(
  look('Look at the flowers', 'Pat’s flowers. There’s a stamp on the tub.'),
  rather(isPlanted('beds', 'bare'), 'Pat’s flowers. Nothing’s come up yet. There’s a stamp on the tub, so it’ll get here.'),
)

function lamp(id: string, x: number, y: number, says = 'A street lamp. It works. Nobody knows why.'): Thing {
  return { id, at: tiles(x, y), tap: tiles(x, y - 2, 1, 2), use: look('Look at the lamp', says) }
}

const isStopped = (save: Save) => save.fitted['tram-lever'] === undefined
const isStepStallOut = (save: Save) => pitchToday(save)?.area === 'street'
const isEmpty = (save: Save) => ways.shop(save) !== null

/** What is broken, and what you catch the tram from. */
const main: Thing[] = [
  // The right half of the double doors. You go in by the left half.
  { id: 'letterbox-flap', at: tiles(4, 9), tap: tiles(4, 8), use: { kind: 'part', part: 'letterbox-flap' } },
  { id: 'vent-clips', at: tiles(8, 9, 2), tap: tiles(8, 7, 2, 2), use: { kind: 'part', part: 'vent-clips' } },
  { id: 'missing-f', at: tiles(23, 9, 2), tap: tiles(22, 5, 4, 4), use: { kind: 'part', part: 'missing-f' } },
  // Until it goes, the tram fills the road: the driver's end, and the rest of it.
  { id: 'tram-lever', at: tiles(21, 14, 3, 2), tap: tiles(21, 13, 3), use: { kind: 'part', part: 'tram-lever' }, clearedBy: 'tram-lever' },
  { id: 'tram-window', at: tiles(24, 14, 6, 2), tap: tiles(24, 13, 6), use: look('Look in at the window', 'Rows of seats, all still facing the harbour. The driver’s end is the left one.'), when: isStopped },
  { id: 'tram-stop', at: tiles(31, 17), tap: [...tiles(30, 15, 3), ...tiles(31, 16)], use: { kind: 'tram-stop' } },
  // Outside the post office, on the Saturdays before the pier has one. Pat is beside it, so that you can see who is minding it.
  { id: 'step-stall', at: tiles(1, 11, 2), tap: tiles(1, 10, 2), use: { kind: 'stall', village: 'street' }, when: isStepStallOut },
  // In somebody else's deckchair.
  { id: 'cat', at: tiles(12, 21), use: cat.cat! },
]

const alongTheRow: Thing[] = [
  { id: 'post-box', at: tiles(5, 9), tap: tiles(5, 8), use: look('Look at the post box', 'The post box. Next collection, five o’clock. Pat can see it from the counter, and does.') },
  { id: 'tomatoes', at: tiles(8, 10), use: look('Look at the tomatoes', '“Tomatoes. Take one, leave something.” The tin has 40p in it, a button, and a very nice note.'), when: hasGotRound('vent-clips') },
  { id: 'cafe-board', at: tiles(12, 10), tap: tiles(12, 9), use: look('Read the board', '“Today’s special: tea.” It’s been rubbed out and written again, so somebody thought about it.') },
  { id: 'cafe-table', at: tiles(13, 10, 3), tap: tiles(13, 9, 3), use: allYear(look('Look at the table', 'A table for two. One of them was a seagull. It’s left half a scone, which isn’t like it.'), rather(tooColdToSitOut, 'A table for two, shut until March. One of the chairs is having a sit down on it.')) },
  { id: 'len-garden', at: tiles(20, 9), tap: tiles(20, 8), use: look('Look at the garden', 'Len’s front garden. Everything in it comes up on time.') },
  { id: 'bicycle', at: tiles(26, 10, 2), tap: tiles(26, 9, 2), use: look('Look at the bicycle', 'Dev’s bicycle. There’s a pillow in the basket.') },
  { id: 'doorbells', at: tiles(30, 9), tap: tiles(30, 8), use: look('Look at the doorbells', 'Six bells. One says “Dev, nights, please don’t”. One says “Mrs Lall.”, with a full stop.') },
  {
    // Nobody knows yet that you make things. From the day they do, there are cards on it.
    id: 'noticeboard-early',
    at: tiles(31, 9, 2),
    tap: tiles(31, 8, 2),
    use: look('Read the noticeboard', '“Lost: one F. Found: one glove. Wanted: whoever’s got the other glove.”'),
    when: save => !isCardDay(save),
  },
  { id: 'noticeboard', at: tiles(31, 9, 2), tap: tiles(31, 8, 2), use: { kind: 'board' }, when: isCardDay },
  { id: 'empty-shop', at: tiles(34, 9, 3), tap: tiles(34, 8, 3), use: look('Look in at the window', 'An empty shop. One chair, one tin of paint, and a very good echo.'), when: isEmpty },
  { id: 'your-window', at: tiles(34, 9, 3), tap: tiles(34, 8, 3), use: look('Look in at the window', 'Your window. There’s a smudge on the glass, at about Wren’s height.'), when: save => !isEmpty(save) },
  {
    id: 'painted-name',
    at: tiles(43, 9),
    tap: tiles(43, 6, 1, 3),
    use: {
      kind: 'look',
      label: 'Look at the wall',
      says: ['There was a name over this door. Somebody’s painted it out, and gone carefully round the edges.'],
      later: [{ after: 'works-door-crank', says: ['The paint’s wearing thin over the door. There’s an M under it.'] }],
    },
  },
  lamp('lamp-lane', 7, 12),
  lamp('lamp-green', 20, 12, 'A street lamp. It hums. Mrs Lall says it’s a little flat.'),
  lamp('lamp-flats', 33, 12),
  { id: 'bus-stop', at: tiles(37, 12), tap: tiles(37, 10, 1, 2), use: {
    kind: 'look',
    label: 'Look at the bus stop',
    says: ['The bus stop. There are two a day, and they like to travel together.'],
    later: [{ after: 'missing-f', nextDay: true, says: ['The bus stop. The man who asked after Ixing waves at the sign now. He’s stopped asking.'] }],
  } },
]

const alongTheSea: Thing[] = [
  // On the sand, seen over the railings.
  { id: 'beach-huts', at: tiles(1, 20, 5), tap: tiles(1, 21, 5, 2), use: look('Look at the beach huts', 'Three beach huts. One’s for swimming, one’s for sandwiches, and one’s for saying you’ve been.') },
  { id: 'deckchairs', at: tiles(6, 19, 2), tap: tiles(6, 18, 2), use: look('Look at the deckchairs', 'Deckchairs, folded. Nobody remembers how they unfold. The cat isn’t saying.') },
  { id: 'tub-steps', at: tiles(12, 19), use: patsFlowers },
  { id: 'tub-stop', at: tiles(32, 19), use: patsFlowers },
  { id: 'len-bench', at: tiles(17, 18), use: look('Look at the bench', 'A bench, facing the sea. One end’s worn smooth. The other end’s been kept free for somebody.') },
  { id: 'sandcastle', at: tiles(8, 22), tap: tiles(8, 21), use: allYear(look('Look at the sandcastle', 'A sandcastle, by Wren. It has a loading bay.'), rather(tooColdToSitOut, 'It was a sandcastle, by Wren. The sea’s had most of it. The loading bay was the last to go.')) },
  {
    id: 'telescope',
    at: tiles(35, 19),
    tap: tiles(35, 18),
    use: {
      kind: 'look',
      label: 'Look at the telescope',
      says: ['A telescope. It’s pointing at the lighthouse, and somebody’s put the cap on.'],
      later: [{ after: 'lens-gear', nextDay: true, says: ['The cap’s off. There’s been a queue.'] }],
    },
  },
  {
    id: 'signpost',
    at: tiles(41, 19),
    tap: tiles(40, 18, 3),
    use: {
      kind: 'look',
      label: 'Read the signpost',
      says: ['Left: home. Right: the harbour. Somebody’s added “eventually”, in pencil.'],
      later: [{ after: 'tram-lever', nextDay: true, says: ['Left: home. Right: the harbour. “Eventually” has been rubbed out.'] }],
    },
  },
  lamp('lamp-home', 3, 19),
  lamp('lamp-bench', 15, 19),
  lamp('lamp-stop', 27, 19, 'A street lamp, with a glove tied to it. It’s waving at the noticeboard.'),
  lamp('lamp-harbour', 39, 19),
  { id: 'bin', at: tiles(22, 19), use: look('Look at the bin', 'The bin’s full, and so is the seagull.') },
]

const doors: Door[] = [
  { at: tiles(-1, 10, 1, 10), tap: tiles(0, 10, 1, 10), name: 'The lane home', to: { room: 'garden', entrance: 'from-street' } },
  { at: tiles(6, 4, 2), tap: tiles(6, 2, 2, 2), name: 'The allotments', to: { room: 'allotments', entrance: 'from-street' }, shut: ways.allotments },
  { at: tiles(3, 9), tap: tiles(3, 8), name: 'The post office', to: { room: 'post-office', entrance: 'from-street' } },
  { at: tiles(11, 9), tap: tiles(11, 8), name: 'The Chipped Mug', to: { room: 'cafe', entrance: 'from-street' } },
  { at: tiles(18, 8), tap: tiles(18, 7), name: 'Len’s cottage', to: { room: 'cottage', entrance: 'from-street' } },
  { at: tiles(29, 9), tap: tiles(29, 8), name: 'The flats', to: { room: 'flats', entrance: 'from-street' } },
  { at: tiles(38, 9), tap: tiles(38, 8), name: 'Your shop', forSale: 'The empty shop', to: { room: 'shop', entrance: 'from-street' }, shut: ways.shop },
  { at: tiles(41, 9, 2), tap: tiles(41, 7, 2, 2), name: 'Unit 4', to: { room: 'works', entrance: 'from-street' }, shut: ways.works },
  { at: tiles(14, 21, 1, 2), tap: tiles(15, 21, 4, 2), name: 'The beach', to: { room: 'tideline', entrance: 'from-street' }, shut: ways.beach },
  { at: tiles(WIDE, 10, 1, 10), tap: tiles(WIDE - 1, 10, 1, 10), name: 'The harbour', to: { room: 'harbour', entrance: 'from-street' }, shut: ways.harbour },
]

export const street: Room = {
  id: 'street',
  area: 'street',
  name: 'The high street',
  outside: true,
  width: WIDE,
  height: 24,
  map: [
    ...Array.from({ length: 5 }, () => wall),
    ...Array.from({ length: 4 }, () => lane),
    laneAndPath,
    ...Array.from({ length: 10 }, () => paved),
    steps,
    beach,
    beach,
    wall,
  ],
  things: [...main, ...alongTheRow, ...alongTheSea],
  doors,
  entrances: {
    'from-garden': { at: { x: 1, y: 12 }, facing: 'right' },
    'from-allotments': { at: { x: 6, y: 6 }, facing: 'down' },
    'from-post-office': { at: { x: 3, y: 10 }, facing: 'down' },
    'from-cafe': { at: { x: 11, y: 10 }, facing: 'down' },
    'from-cottage': { at: { x: 18, y: 10 }, facing: 'down' },
    'from-flats': { at: { x: 29, y: 10 }, facing: 'down' },
    'from-shop': { at: { x: 38, y: 10 }, facing: 'down' },
    'from-works': { at: { x: 41, y: 10 }, facing: 'down' },
    'from-harbour': { at: { x: 42, y: 12 }, facing: 'left' },
    'from-beach': { at: { x: 13, y: 22 }, facing: 'left' },
    'off-the-tram': { at: { x: 27, y: 17 }, facing: 'down' },
  },
  spots: {
    // On the bench itself, at the worn end.
    'bench': { at: { x: 18, y: 18 }, facing: 'down' },
    'tram': { at: { x: 29, y: 17 }, facing: 'left' },
    'sign': { at: { x: 25, y: 10 }, facing: 'up' },
    'stall-pat': { at: { x: 3, y: 11 }, facing: 'down' },
    'marta': { at: { x: 22, y: 11 }, facing: 'right' },
    'by-letterbox-flap': { at: { x: 5, y: 10 }, facing: 'left' },
    // Holding the ladder.
    'by-missing-f': { at: { x: 22, y: 10 }, facing: 'right' },
    'by-tram-lever': { at: { x: 20, y: 16 }, facing: 'right' },
    'by-vent-clips': { at: { x: 10, y: 10 }, facing: 'left' },
    'scene-marta-joins': { at: { x: 36, y: 11 }, facing: 'right' },
    // By the flats, under her own open window.
    'scene-lall-tuesday': { at: { x: 28, y: 10 }, facing: 'down' },
  },
}
