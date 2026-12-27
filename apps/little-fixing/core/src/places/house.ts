import type { Save } from '../rules/types'
import type { Room, RoomId, Standing, Thing } from './types'
import { hasComeRound, isCatIn, isUnpacked } from '../rules/house'
import { hasReward } from '../rules/rewards'
import { between, isPlanted } from '../story/when'
import { gateSpots } from './gate'
import { partySpots } from './party'
import { allYear, look, rather } from './saying'
import { tiles } from './types'

/**
 * What breaks in your own house as the year goes on. Until its day each of them is as good as new, and is only whatever it
 * always was. From then on it is broken for anybody to see, and once it is mended it is something to look at. And what you
 * get for mending them, and where people stand about being pleased with it.
 */

interface AtHome {
  thing: Thing
  /** Where Bex stands to watch it go in. */
  bex: Standing
}

function broken(part: string, room: RoomId, at: Thing['at'], tap: Thing['at'], bex: Standing): [RoomId, AtHome] {
  return [room, {
    thing: { id: part, at, tap, use: { kind: 'part', part }, when: (save: Save) => hasComeRound(save, part) },
    bex,
  }]
}

const AT_HOME: [RoomId, AtHome][] = [
  broken('kettle-lid-knob', 'kitchen', tiles(1, 0, 2), tiles(1, -1, 2), { at: { x: 3, y: 1 }, facing: 'left' }),
  broken('curtain-rail-end', 'bedroom', tiles(2, -1, 2), tiles(2, -3, 2, 3), { at: { x: 4, y: 1 }, facing: 'left' }),
  // Beside the way in, and never in it.
  broken('door-stop', 'kitchen', tiles(6, 6), tiles(6, 5), { at: { x: 7, y: 5 }, facing: 'left' }),
  broken('window-box-brackets', 'garden', tiles(14, 6, 2), tiles(14, 4, 2, 2), { at: { x: 16, y: 7 }, facing: 'left' }),
  // The plughole end. The taps end is the shower’s, as it always has been.
  broken('bath-plug', 'bathroom', tiles(0, 1, 2), tiles(0, 0, 2, 2), { at: { x: 2, y: 3 }, facing: 'left' }),
  broken('cat-flap-hinge', 'kitchen', tiles(7, -1), tiles(7, -2, 1, 2), { at: { x: 8, y: 1 }, facing: 'left' }),
  // Over the table, at the end where it comes down. The other end of the table is still a table.
  broken('clothes-airer', 'kitchen', tiles(8, 3), tiles(8, 1, 2, 2), { at: { x: 9, y: 3 }, facing: 'left' }),
  broken('landing-lamp', 'bedroom', tiles(4, 9), tiles(4, 8), { at: { x: 3, y: 8 }, facing: 'right' }),
]

const cupboard = { at: tiles(1, 5, 2), tap: tiles(1, 3, 2, 2) }
const inTheCupboard = { kind: 'look', label: 'Look in the airing cupboard' } as const

/** It has moved in, and it has nothing to say about it. */
const onTheBed = allYear(
  look('Look at the cat', 'The cat. It’s in, because of the weather. There’s one set of wet feet across the floor, and it isn’t yours.'),
  rather(between(0, 10), 'The cat’s asleep on the end of your bed. It was up all night, being asleep on the end of your bed.'),
  rather(between(18, 21), 'The cat has the end of the bed. It’s left you the rest, which is handsome of it.'),
  rather(between(21, 24), 'The cat looks at you, and at your pillow, and at you. It’s been waiting up.'),
)

/** What Fitz has planted, which is a spool of PLA every Monday until it is a plant again. */
const maize = allYear(
  look('Look at the maize', 'Fitz’s maize. It’s taller than the shed. He’s told the shed.'),
  rather(isPlanted('maize', 'coming'), 'Fitz’s maize, as high as your knee. He measures it when he thinks nobody’s about.'),
  rather(isPlanted('maize', 'over'), 'Fitz’s maize. It’s gone the colour of toast, and it rustles. He says it’s talking about him.'),
  rather(isPlanted('maize', 'bare'), 'Fitz’s maize, under jam jars until it’s warmer. He goes round with a torch and says goodnight to it.'),
)

/** The shelf Bex puts up in your room, and the cupboard in the bathroom, which comes into its own. */
const given: Partial<Record<RoomId, Thing[]>> = {
  'bedroom': [
    // On the end of the bed, and you get to it from the foot of it, so the bed itself is still a bed.
    { id: 'house-cat', at: tiles(1, 4), tap: tiles(0, 3, 2), use: onTheBed, when: isCatIn },
    { id: 'home-shelf', at: tiles(8, 9, 3), tap: tiles(8, 8, 3), use: { kind: 'home-shelf' }, when: save => hasReward(save, 'home-shelf') },
    // Over the poster. You get to it from the window.
    { id: 'everybody', at: tiles(2, -1), tap: tiles(0, -3, 2, 2), use: look('Look at the photograph', 'Everybody, squinting. There’s a gap at the front, about your size. Bex has drawn you in.'), when: save => hasReward(save, 'everybody') },
  ],
  'post-office': [{ id: 'thank-you-shelf', at: tiles(4, -1), use: look('Look at the shelf', 'It says “Thank you” along the edge. There’s jam, a card and a mug. The mug says “You”.'), when: save => hasReward(save, 'thank-you-shelf') }],
  'bathroom': [
    { ...cupboard, id: 'airing-cupboard', use: { ...inTheCupboard, says: ['The airing cupboard. There’s one towel in it, folded into the shape of a towel.'] }, when: save => isUnpacked(save) && !hasReward(save, 'airing-cupboard') },
    { ...cupboard, id: 'dry-filament', use: { ...inTheCupboard, says: ['Your filament, in with the towels. It’s warm, it’s dry, and it’s never been so quiet.'] }, when: save => hasReward(save, 'airing-cupboard') },
  ],
  // Behind the onions, so nobody has to walk round it. You get to it from the path along the greenhouse.
  'allotments': [{ id: 'maize', at: tiles(1, 12, 3), use: maize, when: save => hasReward(save, 'maize') }],
  'street': [{ id: 'pats-window', at: tiles(0, 9, 2), tap: tiles(0, 7, 3, 2), use: { kind: 'pats-window' }, when: save => hasReward(save, 'pats-window') }],
  'railcar': [{ id: 'window-seat', at: tiles(3, 0), tap: tiles(3, 0), use: look('Read the card', '“TAKEN”, says the card on the seat by the window. It’s taken by you, so you take it.'), when: save => hasReward(save, 'window-seat') }],
}

/** Where people come to say thank you, or to say something else and mean it. */
const scenes: Partial<Record<RoomId, Record<string, Standing>>> = {
  'bedroom': { 'scene-reward-home-shelf': { at: { x: 7, y: 8 }, facing: 'left' } },
  'bathroom': { 'scene-reward-airing-cupboard': { at: { x: 3, y: 4 }, facing: 'right' } },
  'kitchen': { 'scene-housewarming': { at: { x: 6, y: 2 }, facing: 'left' } },
  'lens-room': { 'scene-reward-night-boats': { at: { x: 9, y: 2 }, facing: 'left' } },
}

/** The same rooms, with these in front of whatever was only ever to look at: where two share a tile, A gets you the first. */
export function withHouse(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const mine = AT_HOME.filter(([id]) => id === room.id).map(([, one]) => one)
    const beside = Object.fromEntries(mine.map(({ thing, bex }) => [`by-${thing.id}`, bex]))
    return [room.id, {
      ...room,
      things: [...mine.map(({ thing }) => thing), ...given[room.id] ?? [], ...room.things],
      spots: { ...room.spots, ...beside, ...scenes[room.id], ...partySpots(room.id), ...gateSpots(room.id) },
    }]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}
