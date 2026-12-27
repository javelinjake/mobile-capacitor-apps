import type { Save } from '../rules/types'
import type { Thing } from './types'
import { hasGotRound, weatherIs } from '../story/when'
import { allYear, look, rather } from './saying'
import { tiles } from './types'
import { cat, slots } from './uses'

/** Everything in Unit 4 that you can walk up to. The map it stands on is in `works.ts`. */

const isIn = (part: string) => (save: Save) => save.fitted[part] !== undefined
const isYours = (...places: Save['place'][]) => (save: Save) => places.includes(save.place)
const not = (test: (save: Save) => boolean) => (save: Save) => !test(save)

/** You work here from the first bay on, and the ones you bought before stay yours. */
const hasBayOne = isYours('works-1', 'works-2', 'works-3')
const hasBayTwo = isYours('works-2', 'works-3')
const hasBayThree = isYours('works-3')
/** Dov took it when the works shut, and brings it back. */
const hasPress = (save: Save) => save.seen.includes('dov-gives-back')
/** Ida chalks it out once she has said how it has to be made. */
const isChalked = (save: Save) => save.asked.includes('lens-gear') || isIn('lens-gear')(save)

/** How many tiles each of four printers in a row, or each of three, stands on. Four of them are eleven tiles wide. */
const FOUR = [3, 3, 2, 3]
const THREE = [3, 2, 3]

/** A table of printers. Against the wall it is one tile deep, and out on the floor it is three. */
function bank(from: number, x: number, y: number, widths: number[], when: Thing['when']): Thing[] {
  const isAtTheWall = y === 0
  const uses = Object.entries(slots(from, from + widths.length))
  return uses.map(([id, use], index) => {
    const left = x + widths.slice(0, index).reduce((sum, width) => sum + width, 0)
    const wide = widths[index]!
    return isAtTheWall
      ? { id, at: tiles(left, 0, wide), tap: tiles(left, -2, wide, 2), use, when }
      : { id, at: tiles(left, y, wide, 3), use, when }
  })
}

/**
 * There are twelve stands in the first bay and six in each of the others, from when a printer made one thing at a time. A
 * village from those days may still have them all. `stands.ts` says who stands where, and it is never behind a chain.
 */
const bays: Thing[] = [
  { id: 'bay-1', at: tiles(15, 10, 12), use: { kind: 'for-sale', place: 'works-1' }, when: not(hasBayOne) },
  { id: 'bay-2', at: tiles(29, 10, 9), use: { kind: 'for-sale', place: 'works-2' }, when: not(hasBayTwo) },
  { id: 'bay-3', at: tiles(39, 10, 9), use: { kind: 'for-sale', place: 'works-3' }, when: not(hasBayThree) },
  ...bank(0, 15, 0, FOUR, hasBayOne),
  ...bank(4, 15, 2, FOUR, hasBayOne),
  ...bank(8, 15, 6, FOUR, hasBayOne),
  ...bank(12, 29, 0, THREE, hasBayTwo),
  ...bank(15, 29, 2, THREE, hasBayTwo),
  ...bank(18, 40, 0, THREE, hasBayThree),
  ...bank(21, 40, 2, THREE, hasBayThree),
  // At the end of the rail, so it is on the way to all of them.
  { id: 'shelf', at: tiles(27, 10, 2), tap: tiles(27, 8, 2, 2), use: { kind: 'shelf' }, when: hasBayOne },
  {
    // The tin she left. You can walk over the gear itself, but it is the gear that people tap.
    id: 'chalks',
    at: tiles(36, 8),
    tap: tiles(29, 5, 6, 5),
    use: look('Look at the chalk', 'The big gear, chalked out life size, in eight pieces. The cat’s walked all the way round it, to check.', {
      'lens-gear': 'All eight pieces coloured in, right up to the lines. She didn’t hurry it.',
    }),
    when: save => hasBayTwo(save) && isChalked(save),
  },
  { id: 'armchair', at: tiles(43, 7, 2), tap: tiles(43, 6, 2), use: look('Look at the armchair', 'For watching them all go at once. You sat down for a minute. That was two hours ago.'), when: hasBayThree },
]

const patternRoom: Thing[] = [
  { id: 'pattern-drawer-pulls', at: tiles(1, 0, 3), tap: tiles(1, -3, 3, 3), use: { kind: 'part', part: 'pattern-drawer-pulls' } },
  // The small door itself, with the note under it. Once the knob has been taken, you walk through here.
  { id: 'telescope-focus-knob', at: tiles(8, -1), tap: tiles(8, -3, 1, 2), use: { kind: 'part', part: 'telescope-focus-knob' }, clearedBy: 'telescope-focus-knob' },
  {
    id: 'drawing-board',
    at: tiles(1, 3, 3, 2),
    use: look('Look at the drawing board', 'A drawing board. The pencil on it is sharp. It looks like it expects somebody back.', {
      'pattern-drawer-pulls': { nextDay: 'Bex is copying out the best ones. The best ones so far are all of them.' },
    }),
  },
  { id: 'rolls', at: tiles(9, 0), tap: tiles(9, -1), use: look('Look at the rolls', 'Drawings too long for a drawer. The long one’s the railings. The very long one’s the pier.') },
]

const hall: Thing[] = [
  { id: 'lockers', at: tiles(0, 10, 4), tap: tiles(0, 7, 4, 3), use: look('Look at the lockers', 'One of them has a lunch in it. It’s had a lunch in it for a very long time. Leave it be.') },
  { id: 'time-clock', at: tiles(4, 10), tap: tiles(4, 8, 1, 2), use: look('Look at the clock', 'The clocking-in clock. It goes ping as you walk past. It thinks you’re late.') },
  {
    id: 'coat-hooks',
    at: tiles(9, 10, 2),
    tap: tiles(9, 8, 2, 2),
    use: look('Look at the coat hooks', 'Thirty coat hooks and one flat cap. It’s been very patient.', {
      'canteen-urn-tap': { nextDay: 'There are coats on the hooks again. Everybody’s left the cap where it is, out of respect.' },
    }),
  },
  {
    id: 'old-gear',
    at: tiles(5, 14, 4, 4),
    tap: tiles(5, 13, 4),
    use: look('Look at the gear', 'A gear taller than you are. The plate says: NUMBER ONE. NO BICYCLES.', {
      'belt-roller': { nextDay: 'NUMBER ONE, says the plate. NO BICYCLES. Tomasz has parked very neatly, over by the lockers.' },
    }),
  },
  { id: 'press', at: tiles(0, 15, 2, 2), tap: tiles(0, 14, 2), use: look('Look at the press', 'The iron press. M F. You tried it on a biscuit. It’s very good on biscuits.'), when: hasPress },
  { id: 'press-gap', at: tiles(0, 15, 2, 2), use: look('Look at the bench', 'A bench, thick with dust. There’s one clean square on it, about the size of a toaster.'), when: not(hasPress) },
  { id: 'crates', at: tiles(0, 21, 2, 2), tap: tiles(0, 20, 2), use: look('Look at the crates', 'Four crates of hinges. All of them say THIS WAY UP. One of them is.') },
  { id: 'fire-buckets', at: tiles(12, 21, 2), tap: tiles(12, 20, 2), use: look('Look at the fire buckets', 'Three fire buckets. SAND, SAND and SANDWICHES. It’s been a while since anybody checked.') },
  { id: 'skylight-catch', at: tiles(12, 0), tap: tiles(11, -5, 3, 5), use: { kind: 'part', part: 'skylight-catch' } },
  { id: 'buckets', at: [...tiles(11, 4), ...tiles(13, 6)], use: look('Look at the buckets', 'Two buckets, two different drips. One more and it’d be a tune.'), when: not(isIn('skylight-catch')) },
  { id: 'deckchair', at: tiles(11, 4), tap: tiles(11, 3), use: allYear(look('Look at the deckchair', 'A deckchair, in the only square of sun. It has to be moved along every half an hour.'), rather(weatherIs('rain', 'fog', 'snow'), 'A deckchair, where the only square of sun would be. It isn’t in today.')), when: hasGotRound('skylight-catch') },
]

const canteen: Thing[] = [
  { id: 'canteen-urn-tap', at: tiles(19, 17, 2), tap: tiles(19, 15, 2, 2), use: { kind: 'part', part: 'canteen-urn-tap' } },
  {
    id: 'menu',
    at: tiles(21, 17, 3),
    tap: tiles(21, 14, 3, 3),
    use: look('Read the menu', 'MONDAY: PIE. TUESDAY: REST OF PIE. It stops at Wednesday. So did the pie.', {
      'canteen-urn-tap': 'TODAY: TEA. Under it, smaller, in Sunita’s writing: AND PIE.',
    }),
  },
  {
    id: 'mug-rings',
    at: tiles(18, 19, 4, 3),
    use: look('Look at the table', 'A long table, with a ring from every mug that ever stood on it. They nearly join up.', {
      'canteen-urn-tap': { nextDay: 'There’s a new ring on the table. It’s still wet. It joins the last two up.' },
    }),
  },
  {
    id: 'dominoes',
    at: tiles(24, 19, 4, 3),
    use: look('Look at the dominoes', 'Dominoes, left in the middle of a game. It’s been somebody’s turn for a while now.', {
      'canteen-urn-tap': { nextDay: 'They’ve finished the game of dominoes. It turned out it was nobody’s turn. They’d won.' },
    }),
  },
]

const packing: Thing[] = [
  { id: 'belt-roller', at: tiles(33, 15, 15, 2), use: { kind: 'part', part: 'belt-roller' } },
  { id: 'dust-sheets', at: tiles(43, 18, 5, 4), use: look('Look at the dust sheets', 'Dust sheets. Dov carried the machines out years ago. Nobody’s told the sheets.') },
  {
    id: 'truck',
    at: tiles(44, 12, 2),
    tap: tiles(44, 11, 2),
    use: look('Look at the truck', 'A little truck. Its rails used to go all the way to the station. Now it’s having a sit down.', {
      'belt-roller': { nextDay: 'The little truck has parcels in it. Tomasz takes it to the door and back. It’s only fair.' },
    }),
  },
  { id: 'trolley', at: tiles(38, 21, 2), tap: tiles(38, 20, 2), use: look('Look at the trolley', 'A trolley. Three of its wheels go straight on. The other one has ideas.') },
  // On top of a crate.
  { id: 'cat', at: [...tiles(33, 20), ...tiles(33, 21)], use: cat.cat! },
]

export const worksThings: Thing[] = [...bays, ...patternRoom, ...hall, ...canteen, ...packing]
