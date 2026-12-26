import type { Save } from '../rules/types'
import type { Door, Room, Thing, Use } from './types'
import { stallIsOn } from '../rules/stall'
import { hasGotRound, inMonths, isPlanted } from '../story/when'
import { allYear, rather } from './saying'
import { tiles } from './types'
import { cat, parts, tram } from './uses'

/**
 * The pier, from the shore at the left to nothing but sea at the right. The big wheel stands in the water behind the first
 * of it, with your stall underneath. Then Mr Cole's, the organ and the ducks, the helter-skelter, the candyfloss and the
 * dodgems, and a bench.
 */

const WIDE = 56
const LIGHTS_OUT = 22 * 60

const isIn = (part: string) => (save: Save) => save.fitted[part] !== undefined

/** Nobody stops at an empty table, however nice the cloth. */
const isWorthALook = (save: Save) => stallIsOn(save) && Object.keys(save.stock).length > 0

/** People come once word has got round, so never on to the tile you mended it from. And they go home when the lights do. */
const visits = (part: string) => (save: Save) => hasGotRound(part)(save) && save.minute < LIGHTS_OUT

const broken = parts('hook-a-duck-rings', 'fair-organ-keys', 'dodgem-corner', 'candyfloss-guard', 'helter-skelter-hooks', 'stall-pegs', 'coin-scoop', 'claw-finger', 'ghost-train-jaw')

const look = (label: string, ...says: string[]): Use => ({ kind: 'look', label, says })
const thenSays = (label: string, says: string, after: string, later: string): Use => ({ kind: 'look', label, says: [says], later: [{ after, says: [later] }] })

function lamp(id: string, x: number, y: number, says = 'A lamp. It’s been painted so often that it’s half paint.'): Thing {
  return { id, at: tiles(x, y), tap: tiles(x, y - 2, 1, 2), use: look('Look at the lamp', says) }
}

const wall = '#'.repeat(WIDE)
/** The shore, the planks, and the narrow bit at the end where the bench is. */
const deck = `${'.'.repeat(7)}${'='.repeat(42)}${'#'.repeat(7)}`
const toTheEnd = `${'.'.repeat(7)}${'='.repeat(48)}#`
/** The arcade stands on the planks, and is open at the front. */
const pastTheArcade = (row: string) => `${row.slice(0, 18)}${'#'.repeat(6)}${row.slice(24)}`
/**
 * One tile wide and one deep, between the organ and the helter-skelter, and between the photo board and the dodgems.
 * Somebody stands at the front of each, and there is no other way out, so nobody gets in.
 */
const withoutNooks = (row: string) => [30, 38].reduce((left, x) => `${left.slice(0, x)}#${left.slice(x + 1)}`, row)

const rides: Thing[] = [
  { id: 'fair-organ-keys', at: tiles(25, 6, 5, 2), tap: tiles(25, 3, 5, 3), use: broken['fair-organ-keys']! },
  { id: 'hook-a-duck-rings', at: tiles(25, 11, 5, 2), tap: tiles(26, 9, 3, 2), use: broken['hook-a-duck-rings']! },
  { id: 'helter-skelter-hooks', at: tiles(31, 6, 4, 2), tap: tiles(31, 0, 4, 6), use: broken['helter-skelter-hooks']! },
  { id: 'candyfloss-guard', at: tiles(33, 11, 3, 2), tap: tiles(33, 10, 2), use: broken['candyfloss-guard']! },
  // All of the floor. She is on it somewhere.
  { id: 'dodgem-corner', at: tiles(39, 6, 9, 5), tap: tiles(39, 4, 9, 2), use: broken['dodgem-corner']! },
]

const yours: Thing[] = [
  // It is only yours once the awning is up. Until then all of the table is Bex’s, with the awning in a heap on it.
  { id: 'stall', at: tiles(12, 11, 3, 2), tap: tiles(14, 9, 1, 2), use: { kind: 'stall' }, when: isIn('stall-pegs') },
  { id: 'stall-pegs', at: tiles(10, 11, 5, 2), tap: [...tiles(10, 9, 2, 2), ...tiles(14, 9, 1, 2)], use: broken['stall-pegs']! },
  { id: 'customer', at: tiles(10, 13), use: look('Look at the man', 'He’s picked everything up once. He’s on his second time round.'), when: isWorthALook },
  { id: 'customer-2', at: tiles(14, 13), use: look('Look at the woman', '“Did you make all of these?” she says, to the table.'), when: isWorthALook },
  { id: 'customer-3', at: tiles(15, 11), use: look('Look at the woman', 'She’s only stopped to finish her chips. She’s been finishing them since lunch.'), when: isWorthALook },
]

const theShore: Thing[] = [
  { id: 'tram-stop', at: tiles(2, 13), tap: tiles(1, 11, 3, 2), use: tram['tram-stop']! },
  { id: 'licence', at: tiles(2, 6, 2), tap: tiles(2, 5, 2), use: look('Read the licence', 'A licence, for one pier. It’s been stamped every spring for twenty years. She’s run out of page.') },
  { id: 'signpost', at: tiles(6, 13), tap: tiles(5, 11, 3, 2), use: look('Read the signpost', 'Right: wheel. Left: chips. The left one’s been leaned on more.') },
  { id: 'tub', at: tiles(4, 6), use: allYear(look('Look at the tub', 'Flowers, in half a barrel. The label says “Do not water with sea.” It’s been learned the hard way.'), rather(isPlanted('beds', 'bare'), 'Half a barrel, with nothing up yet. The label says “Do not water with sea.” Something remembers.')) },
  { id: 'strength', at: tiles(5, 6), tap: tiles(5, 2, 1, 4), use: look('Look at the bell', '“Try your strength.” There’s a dent in the bell. Mrs Lall says she was only leaning on it.') },
  { id: 'rock', at: tiles(8, 6, 2), tap: tiles(8, 5, 2), use: look('Look at the rock', 'Seaside rock. It says LITTLE IXING, all the way through. There are six boxes left.') },
  lamp('lamp-shore', 0, 6, 'A lamp. There’s a gull on it. Nobody’s told the gull that it isn’t a nest.'),
]

const underTheWheel: Thing[] = [
  { id: 'big-wheel', at: tiles(11, 6, 3), tap: tiles(8, 0, 9, 6), use: look('Look up at the wheel', 'Olwen says it doesn’t stop for anybody. You just have to step on as if you meant it.') },
  { id: 'stool', at: tiles(14, 6), use: look('Look at the stool', 'Olwen’s stool, her flask, and a roll of tickets. It’s the roll she started with.') },
  { id: 'arcade-window', at: tiles(21, 7, 2), tap: tiles(21, 5, 2, 2), use: look('Look in at the window', 'Prizes, in a heap. They’ve been in there so long that some of them have paired off.') },
  lamp('lamp-stall', 16, 12),
  { id: 'bench', at: tiles(18, 12, 2), tap: tiles(18, 11, 2), use: look('Look at the bench', 'A bench, and a gull. It moves along for you. It doesn’t move far.') },
]

const alongTheMiddle: Thing[] = [
  lamp('lamp-organ', 24, 7),
  { id: 'cat', at: tiles(22, 12), use: cat.cat! },
  { id: 'prizes', at: tiles(23, 12), tap: tiles(23, 11), use: look('Look at the prizes', 'Goldfish, in bags. They’re plastic. Olwen says it’s the only way they’d agree to it.') },
  { id: 'gerald', at: tiles(30, 12), use: thenSays('Look at Gerald', 'Gerald. He’s bigger than the others, and he sits out. There was an incident.', 'hook-a-duck-rings', 'Gerald. Everybody else got a ring. He’s got a bow tie. He seems to prefer it.') },
  { id: 'duck-girl', at: tiles(27, 13), use: look('Look at the girl', 'She’s had twelve goes. She doesn’t want a prize. She wants Gerald.'), when: visits('hook-a-duck-rings') },
  { id: 'listener', at: tiles(25, 8), use: look('Look at the man', 'He came to see if it was the tune he remembered. He hasn’t said. He’s just stayed.'), when: visits('fair-organ-keys') },
  { id: 'dog', at: tiles(36, 12), use: thenSays('Look at the dog', 'A dog. It’s pink. It’s the happiest dog you’ve ever seen.', 'candyfloss-guard', 'The dog’s nearly dog-coloured again. It’s hoping that’s only for now.') },
  { id: 'photo-board', at: tiles(36, 6, 2), tap: tiles(36, 4, 2, 2), use: look('Look at the board', 'A strongman, with a hole for your face. There’s a hole in his weight as well. That one’s popular.') },
]

const towardsTheSea: Thing[] = [
  { id: 'queue', at: tiles(38, 7), use: look('Look at the queue', 'A queue, for number seven. There are two other cars. Nobody’s in a hurry for those.'), when: visits('dodgem-corner') },
  { id: 'queue-2', at: tiles(37, 8), use: look('Look at the queue', 'She’s been told she’s next. She was told that last time, and it was true then as well.'), when: visits('dodgem-corner') },
  lamp('lamp-dodgems', 38, 13),
  { id: 'deckchairs', at: tiles(41, 13, 2), tap: tiles(41, 12, 2), use: allYear(look('Look at the deckchairs', 'Two deckchairs, facing the sea. They’ve had a word with each other about the wind.'), rather(inMonths('November', 'December', 'January', 'February'), 'Two deckchairs, facing the sea. Nobody’s had the heart to tell them what month it is.')) },
  { id: 'gap', at: tiles(45, 13), use: look('Look down the gap', 'A gap in the boards. There’s a fish down there, looking up it. You’ve both got things to do.') },
  { id: 'lifebelt', at: tiles(48, 14), tap: tiles(48, 13), use: look('Look at the lifebelt', 'It’s been thrown to eleven people. Nine of them were only waving.') },
  lamp('lamp-end', 50, 8, 'The last lamp. It’s got the best view, and it only ever looks down.'),
  { id: 'end-bench', at: tiles(53, 9, 1, 2), tap: tiles(53, 8), use: look('Look at the bench', 'A bench with its back to everything. There’s a flask on it, and a note: “Help yourself.”') },
  { id: 'the-end', at: tiles(55, 9, 1, 3), use: thenSays('Look at the sea', 'The end of the pier. After this it’s only sea, and then it’s Denmark.', 'lens-gear', 'The end of the pier. The light goes out over all that sea now. Then it comes back.') },
]

const doors: Door[] = [
  { at: tiles(-1, 7, 1, 6), tap: tiles(0, 7, 1, 6), name: 'The harbour', to: { room: 'harbour', entrance: 'from-pier' } },
  { at: tiles(19, 7), tap: tiles(19, 5, 1, 2), name: 'The arcade', to: { room: 'arcade', entrance: 'from-pier' } },
]

export const pier: Room = {
  id: 'pier',
  area: 'pier',
  name: 'The pier',
  outside: true,
  width: WIDE,
  height: 20,
  map: [
    ...Array.from({ length: 6 }, () => wall),
    withoutNooks(pastTheArcade(deck)),
    pastTheArcade(deck),
    ...Array.from({ length: 5 }, () => toTheEnd),
    deck,
    deck,
    ...Array.from({ length: 5 }, () => wall),
  ],
  things: [...rides, ...yours, ...theShore, ...underTheWheel, ...alongTheMiddle, ...towardsTheSea],
  doors,
  entrances: {
    'from-harbour': { at: { x: 2, y: 9 }, facing: 'right' },
    'from-arcade': { at: { x: 19, y: 8 }, facing: 'down' },
    'off-the-tram': { at: { x: 4, y: 13 }, facing: 'up' },
  },
  spots: {
    // Olwen: at the bottom of the wheel, clear of the awning, then round by the organ for the evening.
    'wheel': { at: { x: 8, y: 8 }, facing: 'down' },
    'organ': { at: { x: 30, y: 7 }, facing: 'left' },
    'scene-olwen-licence': { at: { x: 7, y: 8 }, facing: 'left' },
    'by-fair-organ-keys': { at: { x: 30, y: 7 }, facing: 'left' },
    'by-hook-a-duck-rings': { at: { x: 24, y: 11 }, facing: 'right' },
    'by-dodgem-corner': { at: { x: 44, y: 11 }, facing: 'up' },
    'by-helter-skelter-hooks': { at: { x: 35, y: 8 }, facing: 'left' },
    // Kit, behind the cart.
    'candyfloss': { at: { x: 35, y: 10 }, facing: 'down' },
    'by-candyfloss-guard': { at: { x: 35, y: 10 }, facing: 'down' },
    // Bex, behind the table. Before there are pegs, with a foot on the awning.
    'stall-bex': { at: { x: 13, y: 10 }, facing: 'down' },
    'by-stall-pegs': { at: { x: 9, y: 12 }, facing: 'right' },
  },
}

/** Mr Cole's: the change booth at the left, the ghost train along the back at the right, and a very loud carpet. */
export const arcade: Room = {
  id: 'arcade',
  area: 'pier',
  name: 'Mr Cole’s arcade',
  outside: false,
  width: 14,
  height: 10,
  map: [
    // Behind the change counter there is only room for Mr Cole. Any further back, and he would have you shut in.
    '###...########',
    '###...########',
    '#.#...########',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
  ],
  things: [
    { id: 'gulls', at: tiles(0, 5, 2, 2), tap: tiles(0, 4, 2), use: look('Look at the game', '“Gull Attack”. You’re a chip. It doesn’t end well, but it does end quickly.') },
    { id: 'tram-game', at: tiles(2, 5, 2, 2), tap: tiles(2, 4, 2), use: look('Look at the game', '“Tram Driver”. Len has the top nine scores. The tenth is somebody called LNE.') },
    { id: 'ghost-train-jaw', at: tiles(8, 2, 3), tap: tiles(8, -2, 3, 4), use: broken['ghost-train-jaw']! },
    { id: 'ghost-car', at: tiles(11, 2, 3), tap: tiles(11, 0, 3, 2), use: look('Look at the ghost train', 'One car, two seats, and a sign: “Screams are appreciated.”') },
    { id: 'coin-scoop', at: tiles(3, 0, 3), tap: tiles(3, -2, 3, 2), use: broken['coin-scoop']! },
    { id: 'claw-finger', at: tiles(5, 5, 2, 2), tap: tiles(5, 3, 2, 2), use: broken['claw-finger']! },
    { id: 'out-of-order', at: tiles(9, 5, 2, 2), tap: tiles(9, 4, 2), use: look('Read the notice', '“OUT OF ORDER.” Underneath, in smaller letters: “So am I. C.”') },
    { id: 'cat', at: tiles(12, 6), use: cat.cat! },
    { id: 'lucky-dip', at: tiles(13, 6), use: look('Look at the lucky dip', 'Lucky dip. It’s mostly sawdust. It says so on the side. The cat’s had three goes.') },
    { id: 'fortune', at: tiles(12, 9, 2), tap: tiles(12, 7, 2, 2), use: look('Ask Madame Zena', '“You will go on a journey,” says the card. “Left at the coin pusher, then mind the step.”') },
    { id: 'bucket', at: tiles(4, 6), use: look('Look at the bucket', 'A bucket of pennies. Somebody won, and then couldn’t think what to do about it.') },
    { id: 'notice', at: tiles(3, 9), use: look('Read the notice', '“Change given. Change also feared.”') },
    { id: 'penny-man', at: tiles(5, 1), use: look('Look at the man', 'He’s won fourteen pennies. It’s cost him sixty. He’d like it known that he’s ahead.'), when: hasGotRound('coin-scoop') },
    { id: 'claw-girl', at: tiles(6, 7), use: look('Look at the woman', 'She nearly had the bear. She’s told the bear.'), when: hasGotRound('claw-finger') },
    { id: 'frightened', at: tiles(11, 4), use: look('Look at the man', 'He’s been round four times. He cried on all of them. He’s getting back in.'), when: hasGotRound('ghost-train-jaw') },
  ],
  doors: [{ at: tiles(7, 10), name: 'The pier', to: { room: 'pier', entrance: 'from-arcade' } }],
  entrances: { 'from-pier': { at: { x: 7, y: 8 }, facing: 'up' } },
  spots: {
    // Mr Cole, behind his counter with the light on. He comes out for bad news, and for good.
    'change': { at: { x: 1, y: 2 }, facing: 'down' },
    'by-coin-scoop': { at: { x: 3, y: 1 }, facing: 'right' },
    'by-claw-finger': { at: { x: 7, y: 6 }, facing: 'left' },
    'by-ghost-train-jaw': { at: { x: 7, y: 3 }, facing: 'right' },
    'scene-cole-unbearable': { at: { x: 7, y: 4 }, facing: 'down' },
  },
}
