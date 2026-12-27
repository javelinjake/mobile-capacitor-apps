import type { Save } from '../../rules/types'
import type { Room, Stay, Thing } from '../types'
import type { VillagePlaces } from './types'
import { isStandingStill, leanOf } from '../../rules/leaning'
import { inMonths, isPlanted, weatherIs } from '../../story/when'
import { allYear, look, rather } from '../saying'
import { tiles } from '../types'
import { cat, parts } from '../uses'

/**
 * Great Wobbling, up on its stilts: three decks with a plank bridge between each, half way up a mountain. The railcar is on
 * the left one, the café on the middle one and the cable car on the right, and it leans to whichever of them you are on.
 */

const broken = parts('table-feet', 'coat-hooks', 'ski-lift-gate', 'handrail-joints', 'snow-shovel-edge', 'cocoa-tap', 'telescope-clamp', 'cable-car-strap', 'picnic-box-latch', 'stilt-braces', 'cable-car')

const see = (id: string, at: Thing['at'], tap: Thing['at'], ...words: Parameters<typeof look>): Thing => ({ id, at, tap, use: look(...words) })

const whenItIsStill = (says: string) => rather((_, save) => isStandingStill(save), says)

/** Your workbench, on its trolley, along the front of whichever deck it has rolled to. */
const trolley = (id: string, x: number, leans: Save['leans']): Thing => ({ id, at: tiles(x, 16, 3), tap: tiles(x, 15, 3), use: { kind: 'bench', bench: 'great-wobbling' }, when: save => leanOf(save) === leans })

/** Three decks, with the bridges between them or without. */
const decks = (between: string) => `#${'='.repeat(12)}${between}${'='.repeat(12)}${between}${'='.repeat(10)}#`

const platform: Room = {
  id: 'great-wobbling',
  area: 'great-wobbling',
  name: 'The platform',
  outside: true,
  width: 42,
  height: 24,
  map: [
    ...Array.from({ length: 6 }, () => '#'.repeat(42)),
    ...Array.from({ length: 4 }, () => decks('###')),
    ...Array.from({ length: 2 }, () => decks('===')),
    ...Array.from({ length: 4 }, () => decks('###')),
    // Over the edge: the rail your workbench runs on, the tops of the stilts, and a good deal of air.
    ...Array.from({ length: 8 }, () => '#'.repeat(42)),
  ],
  things: [
    // The left deck.
    { id: 'railcar', at: tiles(2, 5, 6), tap: tiles(2, 3, 6, 2), use: { kind: 'railcar' } },
    see('name', tiles(8, 5), tiles(8, 3, 1, 2), 'Read the sign', 'GREAT WOBBLING. Somebody’s hung it straight. It’s the only thing that looks crooked.', { 'stilt-braces': { nextDay: 'GREAT WOBBLING. Under it, on a new bit of wood: “(retired)”.' } }),
    { id: 'snow-shovel-edge', at: tiles(11, 5), tap: tiles(11, 3, 1, 2), use: broken['snow-shovel-edge']! },
    trolley('bench-left', 5, 'left'),
    see('goat', tiles(2, 12, 2), tiles(2, 11, 2), 'Look at the goat', 'A goat. It’s leaning the other way from everything else. It thinks that it’s the village that’s crooked.', { 'stilt-braces': { nextDay: 'A goat. It’s still leaning. It’s had a long time to get good at it.' } }),
    {
      id: 'edge',
      at: tiles(10, 16, 2),
      use: allYear(
        look('Look over the edge', 'A long way down, there’s a field with a cow in it. The cow’s looking up. It’s waiting for something to drop.'),
        rather(weatherIs('fog'), 'You look over the edge. There isn’t one. It’s all been put away in cotton wool.'),
        rather(weatherIs('snow'), 'It’s snowing up. That’s what it looks like from here. It’s changed its mind about the valley.'),
        rather(inMonths('December', 'January', 'February'), 'A long way down, there’s a white field, and a cow in a coat. Somebody’s knitted that.'),
      ),
    },
    // The bridges.
    see('one-at-a-time', tiles(12, 9), tiles(12, 8), 'Read the notice', 'BRIDGE. ONE AT A TIME. Somebody has added “(or two, one at each end)”.', { 'stilt-braces': { nextDay: 'BRIDGE. ONE AT A TIME. Somebody has added “(if you like your own company)”.' } }),
    { id: 'handrail-joints', at: tiles(28, 9, 3), tap: tiles(28, 8, 3), use: broken['handrail-joints']! },
    // The middle deck.
    { id: 'level', at: tiles(24, 5, 2), tap: tiles(18, 1, 8, 2), use: allYear(look('Look at the spirit level', 'The café’s sign is a real spirit level. The bubble’s at whichever end you’re not.'), whenItIsStill('The bubble’s right in the middle. People come out of the café with their tea, just to look at it.')) },
    see('menu', tiles(18, 5), tiles(18, 3, 1, 2), 'Read the menu', 'THE SPIRIT LEVEL. Soup. Please hold on to your soup.', { 'stilt-braces': { nextDay: 'THE SPIRIT LEVEL. Soup. You may let go of your soup.' } }),
    { id: 'table-feet', at: tiles(18, 12, 2), tap: tiles(18, 11, 2), use: broken['table-feet']! },
    see('table', tiles(24, 12, 2), tiles(24, 11, 2), 'Look at the table', 'A table, with a rim round it like a tray. There’s one pea, going from corner to corner.', { 'stilt-braces': { nextDay: 'A table, with a rim round it. The pea’s stopped. It’s been given its own saucer.' } }),
    { id: 'telescope-clamp', at: tiles(18, 16), tap: tiles(18, 15), use: broken['telescope-clamp']! },
    trolley('bench', 21, 'level'),
    { id: 'stilt-braces', at: tiles(25, 16, 2), tap: tiles(25, 17, 2), use: broken['stilt-braces']! },
    // The right deck.
    { id: 'cable-car', at: tiles(31, 5, 3), tap: tiles(31, 2, 3, 3), use: broken['cable-car']! },
    { id: 'cable-car-strap', at: tiles(39, 5), tap: tiles(39, 3, 1, 2), use: broken['cable-car-strap']! },
    {
      id: 'windsock',
      at: tiles(40, 11),
      tap: tiles(40, 9, 1, 2),
      use: allYear(
        look('Look at the windsock', 'A windsock. It’s a real sock. The other one’s on the washing line, being kept for best.'),
        rather(inMonths('December', 'January', 'February'), 'A windsock, in its winter thickness. There’s a hot water bottle in the toe.'),
      ),
    },
    {
      id: 'tub',
      at: tiles(40, 14),
      tap: tiles(40, 13),
      use: allYear(
        look('Look at the tub', 'Geraniums in a tub, all growing at an angle. They’ve met the village half way.'),
        rather(isPlanted('geraniums', 'bare'), 'A tub, with a stick in it saying GERANIUMS. The stick’s at an angle too.'),
      ),
    },
    { id: 'cat', at: tiles(32, 13), tap: tiles(32, 12), use: cat.cat! },
    trolley('bench-right', 34, 'right'),
  ],
  doors: [
    { at: tiles(21, 5), tap: tiles(21, 3, 1, 2), name: 'The Spirit Level', to: { room: 'spirit-level', entrance: 'from-great-wobbling' } },
    { at: tiles(36, 5, 2), tap: tiles(35, 2, 4, 3), name: 'The cable car up', rides: 'up', to: { room: 'top-station', entrance: 'off-the-cable-car' } },
  ],
  entrances: {
    'off-the-railcar': { at: { x: 5, y: 6 }, facing: 'down' },
    'from-spirit-level': { at: { x: 21, y: 6 }, facing: 'down' },
    'off-the-cable-car': { at: { x: 36, y: 6 }, facing: 'down' },
  },
  spots: {
    'dock': { at: { x: 35, y: 7 }, facing: 'down' },
    'winch': { at: { x: 34, y: 6 }, facing: 'left' },
    'tables': { at: { x: 22, y: 12 }, facing: 'left' },
    'sweeping': { at: { x: 9, y: 9 }, facing: 'right' },
    'rail': { at: { x: 34, y: 13 }, facing: 'right' },
    'by-table-feet': { at: { x: 20, y: 12 }, facing: 'left' },
    'by-handrail-joints': { at: { x: 31, y: 9 }, facing: 'left' },
    'by-snow-shovel-edge': { at: { x: 12, y: 6 }, facing: 'left' },
    'by-telescope-clamp': { at: { x: 17, y: 15 }, facing: 'right' },
    'by-cable-car-strap': { at: { x: 40, y: 6 }, facing: 'left' },
    'by-stilt-braces': { at: { x: 27, y: 15 }, facing: 'left' },
    'by-cable-car': { at: { x: 34, y: 6 }, facing: 'left' },
    // One of them each side of you, so it stays as it is.
    'scene-arriving-great-wobbling': { at: { x: 3, y: 8 }, facing: 'right' },
    'scene-arriving-great-wobbling-2': { at: { x: 8, y: 8 }, facing: 'left' },
    // All on the one deck, for the first time in years.
    'scene-great-wobbling-mended': { at: { x: 21, y: 9 }, facing: 'down' },
    'scene-great-wobbling-mended-2': { at: { x: 19, y: 9 }, facing: 'right' },
    'scene-great-wobbling-mended-3': { at: { x: 23, y: 9 }, facing: 'left' },
  },
}

const cafe: Room = {
  id: 'spirit-level',
  area: 'great-wobbling',
  name: 'The Spirit Level',
  outside: false,
  width: 16,
  height: 9,
  map: [
    ...Array.from({ length: 9 }, () => '................'),
  ],
  things: [
    { id: 'coat-hooks', at: tiles(1, 0, 3), tap: tiles(1, -4, 3, 4), use: broken['coat-hooks']! },
    see('postcard', tiles(4, 0), tiles(4, -4, 1, 4), 'Look at the postcard', 'A postcard of the view from the top. It’s got a ring on it from a mug, and then a good many more.', { 'picnic-box-latch': { nextDay: 'A postcard of the view from the top. Next to it there’s a photograph. It’s mostly thumb.' } }),
    { id: 'cocoa-tap', at: tiles(6, 0, 2), tap: tiles(6, -4, 2, 4), use: broken['cocoa-tap']! },
    see('cups', tiles(8, 0), tiles(8, -4, 1, 4), 'Look at the cups', 'Eleven cups, each on a bit of string. They go one way, and then they go the other. It’s quite restful.', { 'stilt-braces': { nextDay: 'Eleven cups, each on a bit of string. The strings are for old times’ sake.' } }),
    { id: 'picnic-box-latch', at: tiles(10, 0, 2), tap: tiles(10, -4, 2, 4), use: broken['picnic-box-latch']! },
    see('window', tiles(13, 0, 2), tiles(13, -4, 2, 4), 'Look out of the window', 'The mountain, going up out of the top of the window. There’s a stool here, turned to face the wall.', { 'picnic-box-latch': { nextDay: 'The mountain. The stool’s been turned round, and there’s a second one next to it.' } }),
    see('table', tiles(2, 4, 2), [], 'Look at the table', 'A table, screwed to the floor. The chairs aren’t. You sit down here, and have your pudding over there.', { 'stilt-braces': { nextDay: 'A table and two chairs. They’ve all been in the same place since yesterday.' } }),
    { id: 'marble', at: tiles(7, 4), use: allYear(look('Look at the marble', 'A saucer, with a marble in it. It’s how they tell which end needs somebody standing at it.'), whenItIsStill('A saucer, with a marble in the very middle. Somebody’s given it a tiny certificate.')) },
    see('other-table', tiles(11, 4, 2), [], 'Look at the table', 'Two mugs, one at each end. They say STAN and DOT. The one that says DOT is next to Stan’s chair.'),
    { id: 'stove', at: tiles(15, 3, 1, 2), use: allYear(look('Look at the stove', 'A stove. The kettle’s on a hook over it, so that it stays level while the café doesn’t.'), whenItIsStill('A stove, with a kettle on it. It’s sitting down, for the first time in its life.')) },
  ],
  doors: [{ at: tiles(8, 9), name: 'The platform', to: { room: 'great-wobbling', entrance: 'from-spirit-level' } }],
  entrances: { 'from-great-wobbling': { at: { x: 8, y: 8 }, facing: 'up' } },
  spots: {
    'counter': { at: { x: 5, y: 2 }, facing: 'down' },
    'stove': { at: { x: 14, y: 5 }, facing: 'right' },
    'lunch': { at: { x: 13, y: 4 }, facing: 'left' },
    'by-coat-hooks': { at: { x: 4, y: 1 }, facing: 'left' },
    'by-cocoa-tap': { at: { x: 8, y: 1 }, facing: 'left' },
    'by-picnic-box-latch': { at: { x: 12, y: 1 }, facing: 'left' },
  },
}

const havePicnicked = (save: Save) => save.seen.includes('the-view')

const topStation: Room = {
  id: 'top-station',
  area: 'great-wobbling',
  name: 'The top station',
  outside: true,
  width: 26,
  height: 16,
  map: [
    ...Array.from({ length: 6 }, () => '#'.repeat(26)),
    ...Array.from({ length: 3 }, () => `#${':'.repeat(24)}#`),
    ...Array.from({ length: 3 }, () => `#${','.repeat(24)}#`),
    ...Array.from({ length: 2 }, () => `##${','.repeat(22)}##`),
    ...Array.from({ length: 2 }, () => '#'.repeat(26)),
  ],
  things: [
    see('name', tiles(1, 5), tiles(1, 3, 1, 2), 'Read the sign', 'TOP. There’s an arrow on it, pointing up. Somebody’s crossed that out.'),
    see('floor', tiles(6, 8), [], 'Look at the ground', 'Rock. It’s the only flat floor in Great Wobbling, and it’s at the top of a mountain.', { 'stilt-braces': { nextDay: 'Rock. It used to be the only flat floor in Great Wobbling. It’s being very good about it.' } }),
    { id: 'ski-lift-gate', at: tiles(9, 5, 2), tap: tiles(9, 3, 2, 2), use: broken['ski-lift-gate']! },
    see('ski-lift', tiles(12, 5, 2), tiles(12, 1, 2, 4), 'Look at the ski lift', 'A ski lift, for one person at a time. The chairs go round all by themselves, and look at the view.'),
    {
      id: 'view',
      at: tiles(17, 5, 5),
      tap: tiles(17, 2, 5, 3),
      use: allYear(
        look('Look at the view', 'All of it, at once. Right at the far edge there’s the sea, and a very small lighthouse. You know that one.', { 'lens-gear': 'All of it, at once. Right at the far edge there’s the sea, and a small light, going round. You know that one.' }),
      ),
    },
    see('seat', tiles(18, 11, 3), tiles(18, 10, 3), 'Look at the seat', 'A seat, with room for two. It’s as good as new. There’s a little brass plate on it, that says “ANY TIME”.', { 'picnic-box-latch': { nextDay: 'A seat, with room for two. There are crumbs on it, at both ends.' } }),
    {
      id: 'cairn',
      at: tiles(23, 8),
      tap: tiles(23, 7),
      use: allYear(
        look('Look at the stones', 'A pile of stones. Everybody who gets up here puts one on. One of them’s a scone.'),
        rather(inMonths('December', 'January', 'February'), 'A pile of stones, with a woolly hat on. The scone’s got one too.'),
      ),
    },
    see('chough', tiles(4, 11), [], 'Look at the bird', 'A black bird with red legs. It walks up to your sandwich as if it’s come about the sandwich.'),
  ],
  doors: [{ at: tiles(3, 5, 2), tap: tiles(2, 2, 4, 3), name: 'The cable car down', rides: 'down', to: { room: 'great-wobbling', entrance: 'off-the-cable-car' } }],
  entrances: { 'off-the-cable-car': { at: { x: 3, y: 6 }, facing: 'down' } },
  spots: {
    'seat': { at: { x: 17, y: 11 }, facing: 'up' },
    'seat-2': { at: { x: 21, y: 11 }, facing: 'up' },
    'by-ski-lift-gate': { at: { x: 11, y: 6 }, facing: 'left' },
    'scene-the-view': { at: { x: 18, y: 8 }, facing: 'up' },
    'scene-the-view-2': { at: { x: 19, y: 8 }, facing: 'up' },
    'scene-the-view-3': { at: { x: 16, y: 9 }, facing: 'right' },
  },
}

const at = (hour: number) => hour * 60

/** Stan and Dot are hardly ever on the same side of anything. If one of them moves, so does the other. */
const people: Record<'Morwenna' | 'Stan' | 'Dot', Stay[]> = {
  Morwenna: [
    { from: 0, room: 'great-wobbling', spot: 'dock' },
    { from: at(12.5), room: 'spirit-level', spot: 'lunch' },
    { from: at(13.5), room: 'great-wobbling', spot: 'dock' },
    { from: at(20), room: 'great-wobbling', spot: 'winch' },
  ],
  Stan: [
    { from: 0, room: 'spirit-level', spot: 'counter' },
    { from: at(10), room: 'great-wobbling', spot: 'sweeping' },
    { from: at(12), room: 'spirit-level', spot: 'counter' },
    { from: at(16), room: 'great-wobbling', spot: 'tables' },
    { from: at(16), room: 'top-station', spot: 'seat', when: havePicnicked },
    { from: at(18), room: 'spirit-level', spot: 'counter' },
  ],
  Dot: [
    { from: 0, room: 'great-wobbling', spot: 'tables' },
    { from: at(10), room: 'great-wobbling', spot: 'rail' },
    { from: at(12), room: 'spirit-level', spot: 'stove' },
    { from: at(14), room: 'great-wobbling', spot: 'tables' },
    { from: at(16), room: 'spirit-level', spot: 'stove' },
    { from: at(16), room: 'top-station', spot: 'seat-2', when: havePicnicked },
    { from: at(18), room: 'spirit-level', spot: 'stove' },
  ],
}

export const greatWobbling = {
  rooms: { 'great-wobbling': platform, 'spirit-level': cafe, 'top-station': topStation },
  people,
} satisfies VillagePlaces
