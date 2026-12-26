import type { Save, Who } from '../rules/types'
import type { Tile } from '../rules/walk'
import type { LaterWords } from './saying'
import type { Instead, Room, Thing } from './types'
import { beesAreIn, isPlanted } from '../story/when'
import { inOrder, rather } from './saying'
import { tiles } from './types'
import { ways } from './ways'

/** Something to look at. `later` is what it says once a part is in, and `instead` in some months until then. */
function look(id: string, at: Tile[], tap: Tile[], label: string, says: string[], later: LaterWords = {}, when?: Thing['when'], ...instead: Instead[]): Thing {
  return { id, at, tap, use: { kind: 'look', label, says, later: inOrder(later), instead }, ...(when ? { when } : {}) }
}

/** Two in the afternoon until four. One a day, and it is always the same one. */
const TRAIN = { comes: 14 * 60, goes: 16 * 60 }
const hasTrains = (save: Save) => save.fitted['ticket-machine-gear'] !== undefined

/**
 * Whether there is a train to look at. The very first comes the moment there are tickets for it, and it stays to be met:
 * until four, or until its guard has waved it off without him. After that it keeps to the timetable.
 */
function isIn(save: Save): boolean {
  if (!hasTrains(save))
    return false
  if (!save.seen.includes('first-train'))
    return true
  if (save.day === save.fitted['ticket-machine-gear']!.day)
    return save.minute < TRAIN.goes && !save.seen.includes('tomasz-stays')
  return save.minute >= TRAIN.comes && save.minute < TRAIN.goes
}

/** Ines got off the first train. Everybody else in the village walks in, or comes on the tram. */
export const comesByTrain = (save: Save, who: Who) => who === 'Ines' && !save.seen.includes('first-train')

/** Village minutes for a visitor to get off and have a look round, and to be back on board in good time. */
const STROLL = 10

/** People get off it, once there is something they have come to see. Nobody is before Ines: she was the first in twenty-two years. */
function comesFor(part: string) {
  return (save: Save) => isIn(save) && save.seen.includes('first-train') && save.fitted[part] !== undefined
    && save.minute >= TRAIN.comes + STROLL && save.minute < TRAIN.goes - STROLL
}

/**
 * The end of the line. The ticket hall and the buffet have their fronts off, and the platform runs along in front of them.
 * The rails stop at two buffers, so the way from the forecourt goes round the end of them. There is a footbridge at the
 * other end, by the big door of the works, and the signal box is on the far side. The tram stops at the end of its own
 * line, on the forecourt, and nobody walks behind it: it would hide them.
 */
export const station: Room = {
  id: 'station',
  area: 'station',
  name: 'The old station',
  outside: true,
  width: 44,
  height: 24,
  map: [
    ...Array.from({ length: 4 }, () => '#'.repeat(44)),
    '#########;############;#####################',
    '########;;;;;;;;;;#;;;;;;;######..##.......#',
    '########;;;;;;;;;;;;;;;####................#',
    '###........................................#',
    '###........................................#',
    '###........................................#',
    '###......##..............##.....==.........#',
    ...Array.from({ length: 4 }, () => '###....#########################==##########'),
    '#####..#########################==##########',
    '#####.......####################==##########',
    '#####.......####################==#,,,,,,,,#',
    '#####.......###################,,,,,,,,,,,,#',
    '#####...#...############===##,,,,,,,,,,,,,,#',
    '#...........:::::::::::::::::::::::,,,,,,,,#',
    '#...........:::::::::::::::::::::::,,,,,,,,#',
    ...Array.from({ length: 2 }, () => '#########...################################'),
  ],
  things: [
    // The ticket hall.
    look('poster', tiles(8, 4), tiles(8, 0, 3, 2), 'Look at the poster', ['A railway poster. COME AND SEE THE LIGHT, it says. It’s a very old poster.'], { 'lens-gear': ['COME AND SEE THE LIGHT. It’s a very old poster, and it’s right again.'] }),
    look('ticket-office', tiles(10, 4), tiles(8, 2, 3, 2), 'Look at the ticket office', ['The ticket office. The glass is very clean. There’s been a lot of time for it.'], { 'ticket-machine-gear': { nextDay: 'The ticket office. There’s been a queue. It was one person, but they queued.' } }),
    { id: 'model-train-coupling', at: tiles(11, 4, 4), tap: tiles(11, 3, 4), use: { kind: 'part', part: 'model-train-coupling' } },
    look('clock', tiles(15, 4), tiles(11, 0, 4, 3), 'Look at the clock', ['The station clock. It’s got both its hands, and it won’t stop showing people.']),
    { id: 'ticket-machine-gear', at: tiles(16, 4), tap: tiles(16, 2, 1, 2), use: { kind: 'part', part: 'ticket-machine-gear' } },
    look('departures', tiles(17, 4), tiles(15, 0, 3, 2), 'Read the departures', ['Departures. One line, in chalk. NOT TODAY.'], { 'ticket-machine-gear': ['Departures. In at two, out at four. It’s a short read, but it’s got a happy ending.'] }),
    look('lost-property', tiles(18, 5), tiles(18, 4), 'Look at the lost property', ['Lost property: an umbrella, a trombone and one hat. The hat looked up when you came in.']),
    // The buffet.
    look('menu', tiles(20, 4, 2), tiles(19, 1, 3, 3), 'Read the menu', ['TEA, it says. It’s on the back as well, in case you’re still deciding.']),
    look('urn', tiles(23, 4, 2), tiles(23, 2, 2, 2), 'Look at the tea urn', ['The tea urn. It takes forty minutes to boil. That’s what the chairs are for.']),
    look('table', tiles(23, 6, 3), tiles(23, 5, 3), 'Look at the table', ['The chairs are up. Somebody mopped this floor twenty-two years ago, and wanted it to dry.'], { 'bench-end-caps': ['The chairs are down, and there’s a cloth on. The floor must be dry.'] }),
    // The platform.
    look('post-box', tiles(6, 6), tiles(6, 5), 'Look at the post box', ['The station post box. Pat says it’s a long way to come for one letter. Pat comes every day.']),
    { id: 'bench-end-caps', at: tiles(15, 8, 2), use: { kind: 'part', part: 'bench-end-caps' } },
    { id: 'guards-whistle', at: tiles(21, 9, 2), tap: tiles(21, 8, 2), use: { kind: 'part', part: 'guards-whistle' } },
    { id: 'suitcase-wheel', at: tiles(12, 9), tap: tiles(12, 8), use: { kind: 'part', part: 'suitcase-wheel' }, when: hasTrains },
    look('geraniums', tiles(10, 10), [], 'Look at the geraniums', ['Geraniums, with a little sign. PLATFORM ONE. It’s so the geraniums know.'], {}, undefined, rather(isPlanted('geraniums', 'bare'), 'An empty tub, with a little sign. PLATFORM ONE. It’s so the geraniums can find their way back.')),
    look('train', tiles(11, 11, 11), tiles(11, 12, 11, 4), 'Look at the train', ['The train. It’s come a long way to stand here for two hours. It seems very happy with it.'], {}, isIn),
    look('rails', tiles(11, 11, 11), tiles(11, 12, 11, 4), 'Look at the rails', ['The rails. There’s rust, and daisies, and one bee who thinks it’s a garden.'], { 'ticket-machine-gear': ['The rails have gone shiny. It only took the one train. They’d been waiting to.'] }, save => !isIn(save), rather(beesAreIn, 'The rails. There’s rust, and one robin who thinks it’s all his.')),
    look('buffers', tiles(7, 14), tiles(7, 15), 'Look at the buffers', ['The end of the line. After this there’s only the tram, the sea, and somebody’s lunch.']),
    look('bicycle', tiles(3, 9, 2), tiles(3, 8, 2), 'Look at the bicycle', ['A bicycle, chained to the station. The station has never tried to leave.']),
    { id: 'cat', at: tiles(7, 13), tap: tiles(7, 12), use: { kind: 'look', label: 'Say hello', says: ['The cat has all of its parts.'] } },
    { id: 'bench', at: tiles(28, 5, 3), tap: tiles(28, 4, 3), use: { kind: 'bench', bench: 'station' } },
    // Off the train, and in no hurry to get back on it.
    look('visitor', tiles(10, 8), tiles(10, 7), 'Say hello', ['A visitor, photographing the geraniums. The geraniums know.'], {}, comesFor('suitcase-wheel'), rather(isPlanted('geraniums', 'bare'), 'A visitor, photographing an empty tub. “It’s the light,” they say.')),
    look('visitor-2', tiles(14, 5), [], 'Say hello', ['A visitor, nose to the glass. “He’s reading a tiny paper,” they whisper. “It’s today’s.”'], {}, comesFor('model-train-coupling')),
    look('name', tiles(31, 5), tiles(28, 2, 4, 2), 'Read the sign', ['LITTLE FIXING. All twelve letters. Arthur counts them on Sundays.']),
    // The yard of the old works.
    look('buddleia', tiles(34, 5), tiles(34, 3, 1, 2), 'Look at the buddleia', ['Buddleia. Nobody planted it. It moved in when everybody else went home.']),
    // Under a sheet, until there is a railway for it to go on.
    { id: 'railcar', at: tiles(34, 10, 6), tap: tiles(34, 11, 6, 2), use: { kind: 'railcar' } },
    look('bricks', tiles(35, 5), [], 'Look at the bricks', ['Bricks, stacked by somebody who was coming straight back after lunch.']),
    look('truck', tiles(40, 10, 3), tiles(40, 9, 3), 'Look at the truck', ['A truck, full of daisies. It was waiting for a load of hinges, and something else came.'], { 'works-door-crank': { nextDay: 'The daisies have moved up to the front. The truck has boxes in the back. They’ve come to an arrangement.' } }),
    { id: 'works-door-crank', at: tiles(41, 4), tap: tiles(41, 2, 1, 2), use: { kind: 'part', part: 'works-door-crank' } },
    // The far side.
    { id: 'signal-lever-cap', at: tiles(24, 18, 3), tap: tiles(24, 17, 3), use: { kind: 'part', part: 'signal-lever-cap' } },
    look('signal', tiles(28, 19), tiles(28, 15, 1, 4), 'Look at the signal', ['A signal. It says stop. Everything has.'], { 'signal-lever-cap': ['The signal’s been up and down. It was only practising, but you’d never know.'] }),
    look('hello', tiles(15, 19, 6), tiles(15, 17, 6, 2), 'Look at the stones', ['HELLO, in white stones. Arthur paints them every spring, in case of a train.'], { 'ticket-machine-gear': ['HELLO, in white stones. Somebody on the train waved at them.'] }),
    look('spotter', tiles(38, 18), [], 'Read the notebook', ['A folding chair and a notebook. It says: nothing. Nothing. Nothing. Owl. Nothing.'], { 'ticket-machine-gear': ['The notebook says: nothing. Nothing. Owl. Nothing. TRAIN. It’s underlined twice.'] }),
    // The forecourt.
    look('signpost', tiles(12, 19), tiles(12, 18), 'Read the signpost', ['PLATFORM 1, it says. Somebody has painted over the 2. There was never a 2.']),
    { id: 'tram-stop', at: tiles(3, 20), tap: tiles(2, 18, 3, 2), use: { kind: 'tram-stop' } },
  ],
  doors: [
    { at: tiles(9, 24, 3), tap: tiles(9, 23, 3), name: 'The allotments', to: { room: 'allotments', entrance: 'from-station' } },
    // The rails out of it run away to the right, and so does the works.
    { at: tiles(37, 4, 3), tap: tiles(37, 1, 3, 3), name: 'Unit 4', to: { room: 'works', entrance: 'from-station' }, shut: ways.works },
  ],
  entrances: {
    'from-allotments': { at: { x: 10, y: 21 }, facing: 'up' },
    'from-works': { at: { x: 38, y: 6 }, facing: 'down' },
    'off-the-tram': { at: { x: 5, y: 20 }, facing: 'right' },
    // The middle of the train's doors.
    'off-the-railcar': { at: { x: 36, y: 9 }, facing: 'up' },
    'off-the-train': { at: { x: 17, y: 10 }, facing: 'up' },
  },
  spots: {
    // Arthur in the morning, and then in his window. Tomasz is looking down the line, where the train will come from.
    'platform': { at: { x: 13, y: 7 }, facing: 'down' },
    'tickets': { at: { x: 9, y: 4 }, facing: 'down' },
    'train': { at: { x: 20, y: 10 }, facing: 'right' },
    'buffet': { at: { x: 22, y: 4 }, facing: 'down' },
    'suitcase': { at: { x: 13, y: 9 }, facing: 'down' },
    'by-guards-whistle': { at: { x: 20, y: 9 }, facing: 'right' },
    'by-signal-lever-cap': { at: { x: 26, y: 19 }, facing: 'up' },
    'by-ticket-machine-gear': { at: { x: 17, y: 6 }, facing: 'left' },
    'by-bench-end-caps': { at: { x: 14, y: 8 }, facing: 'right' },
    'by-suitcase-wheel': { at: { x: 13, y: 9 }, facing: 'left' },
    'by-model-train-coupling': { at: { x: 11, y: 5 }, facing: 'right' },
    'by-works-door-crank': { at: { x: 42, y: 5 }, facing: 'left' },
    'by-works-door-crank-2': { at: { x: 36, y: 6 }, facing: 'right' },
    // Ines has just got off, near enough to the ticket machine to talk to you, and Arthur has to tell somebody.
    'scene-first-train': { at: { x: 16, y: 9 }, facing: 'up' },
    'scene-first-train-2': { at: { x: 18, y: 10 }, facing: 'left' },
    'scene-tomasz-stays': { at: { x: 23, y: 10 }, facing: 'right' },
    'scene-tomasz-stays-2': { at: { x: 24, y: 9 }, facing: 'down' },
    'scene-joyce-stays': { at: { x: 21, y: 6 }, facing: 'left' },
    'scene-joyce-stays-2': { at: { x: 19, y: 6 }, facing: 'right' },
  },
}
