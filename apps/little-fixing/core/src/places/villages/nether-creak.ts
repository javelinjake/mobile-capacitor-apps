import type { Save } from '../../rules/types'
import type { Room, Stay, Thing } from '../types'
import type { VillagePlaces } from './types'
import { isMillTurning } from '../../rules/mill-power'
import { inMonths, isPlanted, weatherIs } from '../../story/when'
import { allYear, look, rather } from '../saying'
import { tiles } from '../types'
import { cat, parts } from '../uses'

/**
 * Nether Creak, round its mill pond: the railcar and the ferry house on one bank, the mill on the other, and eleven yards
 * of water between them. You can walk round. Nobody mentions it.
 */

const broken = parts('sluice-handle', 'ferry-bell-bracket', 'bobbin-ends', 'butter-churn', 'oar-collar', 'shutter-dog', 'ferry-winder', 'loom', 'flag-clips', 'mill-wheel-paddles', 'mill-wheel')

const see = (id: string, at: Thing['at'], tap: Thing['at'], ...words: Parameters<typeof look>): Thing => ({ id, at, tap, use: look(...words) })

/** Everything here that goes round is on the end of the one axle. */
const whenItTurns = (says: string) => rather((_, save) => isMillTurning(save), says)

/** From one bank to the other, a row at a time: what is under your feet, and `#` for the pond. */
const banks = (west: string, east: string) => `#${west}${'#'.repeat(40 - west.length - east.length)}${east}#`

const pond: Room = {
  id: 'nether-creak',
  area: 'nether-creak',
  name: 'The mill pond',
  outside: true,
  width: 42,
  height: 26,
  map: [
    ...Array.from({ length: 6 }, () => '#'.repeat(42)),
    // The platform, the front of the ferry house, and the front of the mill across the water.
    ...Array.from({ length: 2 }, () => banks(`${'='.repeat(8)}${':'.repeat(5)}`, ':'.repeat(13))),
    ...Array.from({ length: 3 }, () => banks(':'.repeat(13), ':'.repeat(12))),
    // The two landing stages, straight across from each other.
    ...Array.from({ length: 2 }, () => banks(`${':'.repeat(11)}===`, `===${':'.repeat(11)}`)),
    ...Array.from({ length: 3 }, () => banks(','.repeat(12), ','.repeat(12))),
    ...Array.from({ length: 2 }, () => banks(','.repeat(13), ','.repeat(13))),
    banks(','.repeat(15), ','.repeat(15)),
    banks(','.repeat(19), ','.repeat(19)),
    // The long way round, and the bridge nobody mentions.
    ...Array.from({ length: 2 }, () => `#${':'.repeat(18)}====${':'.repeat(18)}#`),
    ...Array.from({ length: 2 }, () => banks(','.repeat(19), ','.repeat(19))),
    ...Array.from({ length: 2 }, () => '#'.repeat(42)),
  ],
  things: [
    { id: 'railcar', at: tiles(2, 5, 6), tap: tiles(2, 3, 6, 2), use: { kind: 'railcar' } },
    see('name', tiles(8, 5), tiles(8, 3, 1, 2), 'Read the sign', 'NETHER CREAK. Under it, in pencil: “It’s the gate.” And under that: “It’s the wheel.”', { 'mill-wheel': { nextDay: 'NETHER CREAK. Somebody’s rubbed out the pencil. There’s nothing left to creak.' } }),
    // The ferry house.
    see('timetable', tiles(10, 5), tiles(9, 3, 2, 2), 'Read the timetable', 'FERRY. Every day, when Osk sees you. Eleven yards. Please have your eleven yards ready.', { 'ferry-winder': { nextDay: 'FERRY. All day, and all night. Osk’s written “it does it by itself”, and underlined it.' } }),
    { id: 'shutter-dog', at: tiles(12, 5), tap: tiles(12, 3, 2, 2), use: broken['shutter-dog']! },
    { id: 'ferry-bell-bracket', at: tiles(11, 10), tap: tiles(11, 8, 1, 2), use: broken['ferry-bell-bracket']! },
    { id: 'ferry-winder', at: tiles(13, 10), tap: tiles(13, 9), use: broken['ferry-winder']! },
    { id: 'oar-collar', at: tiles(13, 13), tap: tiles(13, 14), use: broken['oar-collar']! },
    { id: 'ferry', at: tiles(15, 11, 1, 2), tap: tiles(16, 10, 2, 4), use: { kind: 'ferry', to: 'off-the-ferry-mill' } },
    // On the way from the railcar to the water.
    { id: 'bench', at: tiles(2, 10, 3), tap: tiles(2, 9, 3), use: { kind: 'bench', bench: 'nether-creak' } },
    { id: 'whirligig', at: tiles(8, 13), tap: tiles(8, 12), use: allYear(look('Look at the whirligig', 'A wooden duck on a post, with wings that go round. They don’t. It’s been a very still duck.'), whenItTurns('A wooden duck, going round so fast it’s mostly wings. It’s thinking of leaving.')) },
    {
      id: 'boat',
      at: tiles(2, 14, 3),
      tap: tiles(2, 13, 3),
      use: allYear(
        look('Look at the rowing boat', 'A rowing boat, upside down, with somebody’s washing-up on it. It’s the good boat.', { 'flag-clips': { nextDay: 'A rowing boat, the right way up. Osk’s been thinking about going the long way.' } }),
        rather(inMonths('December', 'January', 'February'), 'A rowing boat, upside down for the winter. There’s a hedgehog under it, and a note saying so.'),
      ),
    },
    see('seat', tiles(6, 17, 3), [], 'Look at the seat', 'A seat, for looking across the water from. It’s worn at one end. That’s Osk’s end.', { 'flag-clips': { nextDay: 'A seat, for looking across the water from. It’s being worn in at the other end now.' } }),
    { id: 'cat', at: tiles(10, 18), tap: tiles(10, 17), use: cat.cat! },
    // All round the pond.
    {
      id: 'pond',
      at: [...tiles(14, 6, 1, 5), ...tiles(27, 8, 1, 3), ...tiles(28, 13, 1, 3)],
      use: allYear(
        look('Look at the pond', 'The mill pond. It’s as flat as a page. It’s been waiting for somebody to pull the plug.', { 'mill-wheel': { nextDay: 'The mill pond. It’s all going gently one way, like people leaving a nice party.' } }),
        rather(weatherIs('rain'), 'The mill pond, in the rain. Every drop gets a ring. The frogs are giving them marks.'),
        rather(weatherIs('snow'), 'The mill pond, with a skin on it. Osk goes out each morning and breaks it, very politely.'),
      ),
    },
    {
      id: 'frogs',
      at: tiles(17, 18, 8),
      tap: tiles(17, 17, 8),
      use: allYear(
        look('Count the frogs', 'You count the frogs. Eleven. You count them again. Nine. They’re very good at this.', { 'mill-wheel': { nextDay: 'You count the frogs. Twelve. They’re all facing the wheel.' } }),
        rather(inMonths('December', 'January', 'February'), 'No frogs. They’re at the bottom, asleep. Osk’s written “0”, and “but they’re in there”.'),
      ),
    },
    // Across the water.
    { id: 'ferry-back', at: tiles(26, 11, 1, 2), tap: tiles(24, 10, 2, 4), use: { kind: 'ferry', to: 'off-the-ferry-home' } },
    { id: 'sluice-handle', at: tiles(28, 5), tap: tiles(28, 4), use: broken['sluice-handle']! },
    { id: 'mill-wheel-paddles', at: tiles(29, 5, 2), tap: tiles(29, 1, 2, 4), use: broken['mill-wheel-paddles']! },
    { id: 'flag-clips', at: tiles(32, 5), tap: tiles(32, 2, 1, 3), use: broken['flag-clips']! },
    see('door-sign', tiles(36, 5), tiles(36, 3, 1, 2), 'Read the slate', 'A slate by the door. “Perpetua is in. The mill is sulking.”', { 'mill-wheel': { nextDay: 'A slate by the door. “We are in.” It’s in Perpetua’s writing.' } }),
    see('millstone', tiles(38, 5, 2), tiles(38, 4, 2), 'Look at the millstone', 'A millstone, leaning on the wall. It’s leaned there so long that the wall’s got used to it.'),
    {
      id: 'tubs',
      at: tiles(40, 8),
      tap: tiles(40, 7),
      use: allYear(
        look('Look at the tub', 'Geraniums, in half a flour barrel. They’ve come up very white, for red ones.'),
        rather(isPlanted('geraniums', 'bare'), 'Half a flour barrel. Something’s asleep in it until the spring. It may only be flour.'),
      ),
    },
    { id: 'roundabout', at: tiles(35, 14, 3, 2), tap: tiles(35, 13, 3), use: allYear(look('Look at the roundabout', 'A roundabout. It’s been stuck since the wheel was. You push it, and it pushes you back.'), whenItTurns('A roundabout, going round with nobody on it, and looking as if somebody should be.')) },
    see('goose', tiles(31, 15), [], 'Look at the goose', 'A goose. She got out through a gate in 1998. She’s not had a single regret.'),
    // It stands on the way round, by itself, and both of them walk past the end of it.
    { id: 'gate', at: tiles(29, 20), tap: tiles(29, 19), use: look('Look at the gate', 'A gate. There’s no fence. There’s a note on it saying “SHUT THIS”, and one saying “WHY”.', { 'flag-clips': { nextDay: 'A gate, propped half way open with a brick. The brick’s got a ribbon on.' } }) },
    see('notice', tiles(18, 19), tiles(18, 18), 'Read the notice', 'BRIDGE. Somebody has added “(not the ferry)”.', { 'ferry-winder': { nextDay: 'BRIDGE. Somebody has added “(not the ferry)”, and then “(sorry, bridge)”.' } }),
    see('stream', [...tiles(20, 19, 2), ...tiles(20, 22, 2, 2)], [], 'Look at the stream', 'The stream, on its way out of the pond. It hasn’t got far to go, so it’s taking its time.'),
  ],
  doors: [
    { at: tiles(11, 5), tap: tiles(11, 3, 1, 2), name: 'The ferry house', to: { room: 'ferry-house', entrance: 'from-nether-creak' } },
    { at: tiles(35, 5), tap: tiles(35, 3, 1, 2), name: 'The mill', to: { room: 'mill', entrance: 'from-nether-creak' } },
  ],
  entrances: {
    'off-the-railcar': { at: { x: 5, y: 6 }, facing: 'down' },
    'from-ferry-house': { at: { x: 11, y: 6 }, facing: 'down' },
    'from-mill': { at: { x: 35, y: 6 }, facing: 'down' },
    'off-the-ferry-home': { at: { x: 14, y: 11 }, facing: 'left' },
    'off-the-ferry-mill': { at: { x: 27, y: 11 }, facing: 'right' },
  },
  spots: {
    'stage': { at: { x: 12, y: 12 }, facing: 'right' },
    'counting': { at: { x: 16, y: 19 }, facing: 'up' },
    'across': { at: { x: 29, y: 13 }, facing: 'left' },
    'wheel': { at: { x: 31, y: 7 }, facing: 'up' },
    'wool': { at: { x: 7, y: 9 }, facing: 'down' },
    'by-ferry-bell-bracket': { at: { x: 10, y: 10 }, facing: 'right' },
    'by-ferry-winder': { at: { x: 14, y: 12 }, facing: 'up' },
    'by-oar-collar': { at: { x: 12, y: 12 }, facing: 'right' },
    'by-shutter-dog': { at: { x: 13, y: 6 }, facing: 'left' },
    'by-sluice-handle': { at: { x: 29, y: 6 }, facing: 'left' },
    'by-mill-wheel-paddles': { at: { x: 31, y: 6 }, facing: 'left' },
    'by-flag-clips': { at: { x: 33, y: 6 }, facing: 'left' },
    'scene-arriving-nether-creak': { at: { x: 9, y: 7 }, facing: 'left' },
    // The first time anybody has seen Osk on the far side of the water.
    'scene-the-other-bank': { at: { x: 29, y: 10 }, facing: 'right' },
    'scene-the-other-bank-2': { at: { x: 31, y: 10 }, facing: 'left' },
    'scene-the-other-bank-3': { at: { x: 30, y: 9 }, facing: 'down' },
    'scene-nether-creak-mended': { at: { x: 30, y: 7 }, facing: 'up' },
    'scene-nether-creak-mended-2': { at: { x: 28, y: 8 }, facing: 'up' },
    'scene-nether-creak-mended-3': { at: { x: 32, y: 8 }, facing: 'up' },
  },
}

const mill: Room = {
  id: 'mill',
  area: 'nether-creak',
  name: 'The mill',
  outside: false,
  width: 16,
  height: 10,
  map: [
    ...Array.from({ length: 10 }, () => '................'),
  ],
  things: [
    // The other end of the axle: the wheel is on the far side of this wall.
    { id: 'mill-wheel', at: tiles(0, 0, 4), tap: tiles(0, -4, 4, 4), use: broken['mill-wheel']! },
    { id: 'stones', at: tiles(5, 0, 3), tap: tiles(5, -4, 3, 4), use: allYear(look('Look at the stones', 'Two millstones, one on top of the other. They’ve been still for years. They’ve got to know each other.'), whenItTurns('The stones are going round. There’s flour coming out, a bit at a time, like good news.')) },
    see('window', tiles(9, 0, 2), tiles(9, -4, 2, 4), 'Look out of the window', 'The pond, and the ferry house on the other side. There’s a chair here. It’s got a dent in it.', { 'flag-clips': { nextDay: 'The pond, and the ferry house on the other side. The chair’s been moved. You can’t see round the flag.' } }),
    see('letters', tiles(12, 0), tiles(12, -4, 1, 4), 'Look at the letters', 'Eleven letters, all in Perpetua’s writing. They’re to the mill. It hasn’t answered.', { 'mill-wheel': { nextDay: 'Twelve letters. The last one only says “Well done.”' } }),
    see('calendar', tiles(14, 0), tiles(14, -4, 1, 4), 'Look at the calendar', 'A calendar from 1998. It’s got “FERRY, 4 o’clock, bring jam” on it, and a line through that.', { 'flag-clips': { nextDay: 'A calendar from 1998. The line’s been rubbed out. It says “jam” on every day after it.' } }),
    { id: 'butter-churn', at: tiles(10, 4), tap: tiles(10, 3), use: broken['butter-churn']! },
    see('table', tiles(3, 4, 3), [], 'Look at the table', 'Two cups, and one of them’s got dust in. “That’s nobody’s,” says a label.', { 'flag-clips': { nextDay: 'Two cups. They’ve both got tea in. The label’s been turned over.' } }),
    see('sacks', tiles(13, 5, 2, 2), tiles(13, 4, 2), 'Look at the sacks', 'Sacks of corn, waiting to be flour. They’ve been told it won’t be long. They’ve been told that before.', { 'mill-wheel': { nextDay: 'Sacks of flour. There’s a white handprint on each of them, and a white cat somewhere.' } }),
    see('broom', tiles(0, 5), tiles(0, 4), 'Look at the broom', 'A broom, turned to face the wall. “It knows what it did,” says Perpetua.'),
  ],
  doors: [{ at: tiles(8, 10), name: 'The mill pond', to: { room: 'nether-creak', entrance: 'from-mill' } }],
  entrances: { 'from-nether-creak': { at: { x: 8, y: 9 }, facing: 'up' } },
  spots: {
    'churn': { at: { x: 11, y: 3 }, facing: 'left' },
    'tea': { at: { x: 2, y: 4 }, facing: 'right' },
    'tea-2': { at: { x: 6, y: 4 }, facing: 'left' },
    'by-butter-churn': { at: { x: 11, y: 4 }, facing: 'left' },
    'by-mill-wheel': { at: { x: 4, y: 1 }, facing: 'left' },
  },
}

const ferryHouse: Room = {
  id: 'ferry-house',
  area: 'nether-creak',
  name: 'The ferry house',
  outside: false,
  width: 16,
  height: 9,
  map: [
    ...Array.from({ length: 9 }, () => '................'),
  ],
  things: [
    see('frog-book', tiles(1, 0, 2), tiles(1, -4, 2, 4), 'Read the frog book', 'THE FROG BOOK. A number for every day, going back years. Next to each one: “I think.”', { 'mill-wheel': { nextDay: 'THE FROG BOOK. Yesterday says “12”. It doesn’t say “I think”.' } }),
    see('lost-property', tiles(4, 0, 2), tiles(4, -4, 2, 4), 'Look at the lost property', 'Things people have left on the ferry. An umbrella. Another umbrella. Half a wardrobe.'),
    { id: 'gramophone', at: tiles(6, 0), tap: tiles(6, -4, 1, 4), use: allYear(look('Look at the gramophone', 'A gramophone that works off the mill. So it doesn’t. There’s a bird’s egg in the horn.'), whenItTurns('A gramophone, going round and round to a waltz. The egg’s been moved to a sock.')) },
    { id: 'bobbin-ends', at: tiles(8, 0, 2), tap: tiles(8, -4, 2, 4), use: broken['bobbin-ends']! },
    { id: 'loom', at: tiles(11, 0, 4), tap: tiles(11, -4, 4, 4), use: broken.loom! },
    see('table', tiles(3, 4, 2), [], 'Look at the table', 'A jigsaw of a pond. It’s all pond. Osk’s done the edges, and is having a think.', { 'flag-clips': { nextDay: 'A jigsaw of a pond, nearly done. There’s jam on some of it.' } }),
    see('stove', tiles(0, 4, 1, 2), [], 'Look at the stove', 'A stove, with two chairs by it. One’s for sitting on. The other one’s for wool.'),
    see('wool', tiles(13, 5, 2), [], 'Look at the wool', 'Balls of wool, sorted by colour. There’s one called “sort of Tuesday”.'),
    see('oars', tiles(15, 3), tiles(15, 2), 'Look at the oars', 'A spare oar, and a spare spare oar. It’s a careful ferry.'),
  ],
  doors: [{ at: tiles(7, 9), name: 'The mill pond', to: { room: 'nether-creak', entrance: 'from-ferry-house' } }],
  entrances: { 'from-nether-creak': { at: { x: 7, y: 8 }, facing: 'up' } },
  spots: {
    'jigsaw': { at: { x: 5, y: 4 }, facing: 'left' },
    'loom': { at: { x: 12, y: 2 }, facing: 'up' },
    'by-bobbin-ends': { at: { x: 10, y: 1 }, facing: 'left' },
    'by-loom': { at: { x: 10, y: 1 }, facing: 'right' },
  },
}

const at = (hour: number) => hour * 60
/** It took a flag to do it. */
const areTalking = (save: Save) => save.seen.includes('the-other-bank')

const people: Record<'Perpetua' | 'Osk' | 'Jory', Stay[]> = {
  Perpetua: [
    { from: 0, room: 'mill', spot: 'churn' },
    { from: at(12), room: 'nether-creak', spot: 'wheel' },
    { from: at(14), room: 'mill', spot: 'churn' },
    { from: at(16), room: 'mill', spot: 'tea', when: areTalking },
    { from: at(17), room: 'nether-creak', spot: 'across' },
    { from: at(20), room: 'mill', spot: 'churn' },
  ],
  Osk: [
    { from: 0, room: 'nether-creak', spot: 'stage' },
    { from: at(13), room: 'ferry-house', spot: 'jigsaw' },
    { from: at(14), room: 'nether-creak', spot: 'stage' },
    { from: at(16), room: 'mill', spot: 'tea-2', when: areTalking },
    { from: at(17), room: 'nether-creak', spot: 'stage' },
    { from: at(19), room: 'nether-creak', spot: 'counting' },
    { from: at(20.5), room: 'ferry-house', spot: 'jigsaw' },
  ],
  Jory: [
    { from: 0, room: 'ferry-house', spot: 'loom' },
    { from: at(11), room: 'nether-creak', spot: 'wool' },
    { from: at(13), room: 'ferry-house', spot: 'loom' },
    { from: at(16), room: 'nether-creak', spot: 'wool' },
    { from: at(19), room: 'ferry-house', spot: 'loom' },
  ],
}

export const netherCreak = {
  rooms: { 'nether-creak': pond, mill, 'ferry-house': ferryHouse },
  people,
} satisfies VillagePlaces
