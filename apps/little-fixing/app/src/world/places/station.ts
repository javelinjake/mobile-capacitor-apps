import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { hasGotRound } from '@ld/little-fixing-core'
import { paintBooth } from '../art/kit/counters'
import { paintHangingLamp } from '../art/kit/lamps'
import { paintSmoke } from '../art/kit/signs'
import { paintBicycle, paintPostBox, paintSignpost, paintStreetLamp, paintTramStop, signpostWide, streetLampGlow } from '../art/kit/street-things'
import { TEAL } from '../art/paint'
import { CHIMNEY, CLOCK, HALL_LAMPS } from '../art/station/building'
import { paintStation, STATION_PICTURE, WHEELS } from '../art/station/ground'
import { paintDepartures, paintFlags, paintLostProperty, paintTeaBar, paintTeaTable, paintTickets } from '../art/station/inside'
import { LAMPS, paintMotes, paintStationLit, paintSunbeams, SUNBEAMS, TEA_LAMP, TINY_LIGHT } from '../art/station/light'
import { BRIDGE, paintBee, paintBridge, paintRust, paintSignal, paintSignalLit } from '../art/station/lineside'
import { paintModelRailway, ROUND } from '../art/station/model-railway'
import { paintHand, paintNameboard } from '../art/station/nameboard'
import { paintPeerer, paintPhotographer } from '../art/station/passengers'
import { paintBricks, paintBuddleia, paintChurns, paintGeraniums, paintLevers, paintPlatformBench, paintSignalBox, paintSpotter, paintSuitcase, paintWhistleTrolley } from '../art/station/things'
import { paintTrain } from '../art/station/train'
import { paintTruck } from '../art/station/truck'
import { DOOR, NAME, paintCrank, paintName, paintWorksDoor } from '../art/station/works-front'
import { benchSprite, catSprite } from './common'
import { pigeons } from './station-pigeons'
import { railcar } from './station-railcar'
import { hasCome, isAbout, trainAt } from './station-train'
import { tram } from './station-tram'
import { takeTurns } from './types'

const { left: LEFT, top: TOP, width, height } = STATION_PICTURE
const has = (save: Save, part: string) => save.fitted[part] !== undefined
const hasTrains = (save: Save) => has(save, 'ticket-machine-gear')
/** Daylight comes through the roof, and goes when the lamps come on. */
const byDay = ({ lamps }: Moment) => Math.round((1 - lamps) * 20) / 20

/** `broken` until its part is in, then a loop of the looks named. */
function mended(part: string, broken: string, looks: string[], seconds: number) {
  return (moment: Moment) => has(moment.save, part) ? looks[takeTurns(moment, looks.length, seconds)]! : broken
}

/** Up for a while, and down for a while: the signal and the lever that works it are the same loop. */
const isPulled = (moment: Moment) => has(moment.save, 'signal-lever-cap') && takeTurns(moment, 2, 1.6) === 1

/** On the ground, in the order they lie: what a railway grows, the train, and the bridge over the pair of them. */
const line: Sprite[] = [
  { name: 'rust', layer: 'floor', x: 136, feet: 252, looks: { rust: () => paintRust(832 - 136) }, now: moment => hasCome(moment) ? null : 'rust' },
  {
    name: 'bee',
    layer: 'floor',
    x: 228,
    feet: 228,
    looks: look => paintBee(Number(look)),
    now: moment => hasCome(moment) ? null : String(takeTurns(moment, 2, 0.12)),
    at: ({ now, isCalm }) => isCalm ? { x: 0, y: 0 } : { x: Math.round(Math.sin(now * 0.7) * 26), y: Math.round(Math.sin(now * 1.9) * 4) },
  },
  {
    name: 'train',
    layer: 'floor',
    x: 0,
    feet: WHEELS + 3,
    looks: { open: () => paintTrain('open'), shut: () => paintTrain('shut') },
    now: (moment) => {
      const train = trainAt(moment)
      return train && (train.isOpen ? 'open' : 'shut')
    },
    at: moment => ({ x: trainAt(moment)?.x ?? 0, y: 0 }),
  },
  { name: 'bridge', layer: 'floor', x: 505, feet: 148 + BRIDGE.height, looks: { bridge: paintBridge } },
]

const hands: Sprite[] = [
  { name: 'hour-hand', x: CLOCK.x, feet: CLOCK.y + CLOCK.size, looks: look => paintHand(Number(look) / 24, true), now: ({ save }) => String(Math.floor(save.minute % 720 / 30)) },
  { name: 'minute-hand', x: CLOCK.x, feet: CLOCK.y + CLOCK.size + 0.1, looks: look => paintHand(Number(look) / 12, false), now: ({ save }) => String(Math.floor(save.minute % 60 / 5)) },
]

const hall: Sprite[] = [
  { name: 'booth', x: 132, feet: 86, looks: { booth: () => paintBooth({ words: 'Tickets' }) } },
  {
    name: 'model-railway',
    part: 'model-train-coupling',
    x: 176,
    feet: 84,
    looks: paintModelRailway,
    now: moment => has(moment.save, 'model-train-coupling') ? String(takeTurns(moment, ROUND, 0.22)) : 'broken',
  },
  ...hands,
  // Again over the lit face, so that you can tell the time at night.
  ...hands.map((hand): Sprite => ({ ...hand, name: `${hand.name}-lit`, sheet: hand.name, isLit: true })),
  { name: 'departures', x: 240, feet: 34, looks: { shut: () => paintDepartures(false), open: () => paintDepartures(true) }, now: ({ save }) => hasTrains(save) ? 'open' : 'shut' },
  { name: 'ticket-machine', part: 'ticket-machine-gear', x: 253, feet: 84, looks: paintTickets, now: mended('ticket-machine-gear', 'broken', ['0', '1', '2', '2'], 0.5) },
  { name: 'lost-property', x: 281, feet: 95, looks: look => paintLostProperty(look === 'looking'), now: ({ now, isCalm }) => !isCalm && now % 9 < 0.9 ? 'looking' : 'waiting' },
  { name: 'flags', layer: 'over', x: 112, feet: 3, looks: { flags: () => paintFlags(318) }, now: ({ save }) => hasTrains(save) ? 'flags' : null },
]

const buffet: Sprite[] = [
  { name: 'tea-bar', x: 316, feet: 86, looks: paintTeaBar, now: mended('bench-end-caps', 'shut', ['0', '1'], 0.6) },
  { name: 'tea-table', x: 370, feet: 111, looks: look => paintTeaTable(look === 'laid'), now: ({ save }) => has(save, 'bench-end-caps') ? 'laid' : 'shut' },
  { name: 'tea-lamp', layer: 'over', x: TEA_LAMP.x, feet: TEA_LAMP.y + TEA_LAMP.drop + 10, looks: { lamp: () => paintHangingLamp({ tone: 'coral', drop: TEA_LAMP.drop }) } },
  { name: 'smoke', layer: 'over', x: CHIMNEY.x + 4, feet: CHIMNEY.y + 2, looks: look => paintSmoke(Number(look)), now: moment => has(moment.save, 'bench-end-caps') ? String(takeTurns(moment, 3, 0.5)) : null },
]

const platform: Sprite[] = [
  { name: 'platform-bench', part: 'bench-end-caps', x: 237, feet: 143, looks: paintPlatformBench, now: moment => has(moment.save, 'bench-end-caps') ? ['sat', 'pecks', 'sat', 'hop'][takeTurns(moment, 4, 0.7)]! : ['flat', 'tipped'][takeTurns(moment, 2, 0.8)]! },
  { name: 'trolley', part: 'guards-whistle', x: 334, feet: 159, looks: paintWhistleTrolley, now: mended('guards-whistle', 'broken', ['right', 'left'], 0.7) },
  { name: 'suitcase', part: 'suitcase-wheel', x: 187, feet: 159, looks: paintSuitcase, now: moment => hasCome(moment) ? mended('suitcase-wheel', 'broken', ['still', 'rolled'], 0.8)(moment) : null },
  { name: 'geraniums', x: 156, feet: 176, looks: { geraniums: paintGeraniums } },
  { name: 'churns', x: 414, feet: 175, looks: { churns: paintChurns } },
  {
    name: 'photographer',
    x: 158,
    feet: 145,
    looks: paintPhotographer,
    now: moment => isAbout('visitor', moment.save) ? ['looks', 'looks', 'flash', 'lowers', 'lowers'][takeTurns(moment, 5, 0.6)]! : null,
  },
  { name: 'peerer', x: 221, feet: 96, looks: paintPeerer, now: moment => isAbout('visitor-2', moment.save) ? ['stands', 'stands', 'tiptoe'][takeTurns(moment, 3, 0.7)]! : null },
  { name: 'post-box', x: 97, feet: 112, looks: { box: paintPostBox } },
  ...LAMPS.map(([x, feet], index): Sprite => ({ name: `lamp-${index}`, sheet: 'station-lamp', x, feet, looks: { lamp: paintStreetLamp } })),
  { name: 'nameboard', x: 438, feet: 92, looks: { name: paintNameboard } },
  benchSprite('station', 452, 97),
  { name: 'sunbeams', layer: 'over', x: SUNBEAMS.x, feet: SUNBEAMS.feet, looks: { beams: paintSunbeams }, alpha: byDay },
  { name: 'motes', layer: 'over', x: SUNBEAMS.x, feet: SUNBEAMS.feet - 40, looks: look => paintMotes(Number(look)), now: moment => String(takeTurns(moment, 3, 0.9)), alpha: byDay },
]

const works: Sprite[] = [
  { name: 'works-door', part: 'works-door-crank', x: DOOR.x, feet: 80, looks: look => paintWorksDoor(look === 'open'), now: ({ save }) => has(save, 'works-door-crank') ? 'open' : 'shut', cracked: () => 'open' },
  { name: 'works-crank', part: 'works-door-crank', x: 652, feet: 86, looks: look => paintCrank(look as 'broken' | 'up' | 'down'), now: mended('works-door-crank', 'broken', ['up', 'down'], 0.9) },
  { name: 'works-name', x: NAME.x, feet: NAME.y + 34, looks: paintName, now: moment => has(moment.save, 'works-door-crank') ? ['clean', 'clean', 'clean', '0', '1', '2', '3'][takeTurns(moment, 7, 0.35)]! : 'ivy' },
  { name: 'buddleia', x: 533, feet: 95, looks: { buddleia: paintBuddleia } },
  { name: 'truck', x: 641, feet: 169, looks: { daisies: () => paintTruck(false), boxes: () => paintTruck(true) }, now: ({ save }) => hasGotRound('works-door-crank')(save) ? 'boxes' : 'daisies' },
  { name: 'bricks', x: 560, feet: 96, looks: { bricks: paintBricks } },
]

const SIGNS = [{ words: 'Platform 1', way: 'left' }, { words: 'Signals', way: 'right' }] as const

const forecourt: Sprite[] = [
  { name: 'tram-stop', x: 35, feet: 336, looks: { stop: () => paintTramStop() } },
  { name: 'signpost', x: 200 - Math.floor(signpostWide(SIGNS) / 2), feet: 317, looks: { signs: () => paintSignpost(SIGNS) } },
  { name: 'bicycle', x: 48, feet: 159, looks: { bicycle: () => paintBicycle(TEAL) } },
  catSprite(113, 222),
  ...tram,
  ...pigeons,
]

const farSide: Sprite[] = [
  { name: 'signal-box', x: 362, feet: 298, looks: { box: paintSignalBox } },
  { name: 'levers', part: 'signal-lever-cap', x: 383, feet: 304, looks: look => paintLevers(look as 'sock' | 'up' | 'pulled'), now: moment => !has(moment.save, 'signal-lever-cap') ? 'sock' : isPulled(moment) ? 'pulled' : 'up' },
  { name: 'signal', part: 'signal-lever-cap', x: 456, feet: 319, looks: look => paintSignal(look === 'go'), now: moment => isPulled(moment) ? 'go' : 'stop' },
  { name: 'signal-lamp', x: 456, feet: 275, isLit: true, breaksWith: 'signal-lever-cap', looks: look => paintSignalLit(look === 'go'), now: moment => isPulled(moment) ? 'go' : 'stop' },
  { name: 'spotter', x: 606, feet: 304, looks: { spotter: paintSpotter } },
]

export const station = {
  station: {
    paint: paintStation,
    picture: { x: -LEFT, y: -TOP, width, height },
    bounds: { x: -80, y: -64, width: 784, height: 464 },
    hasWayOutBelow: true,
    sprites: [...railcar, ...line, ...hall, ...buffet, ...platform, ...works, ...forecourt, ...farSide],
    glows: [
      ...LAMPS.map(([x, feet]) => streetLampGlow(x + LEFT, feet + TOP)),
      ...HALL_LAMPS.map(x => ({ x: x + 6 + LEFT, y: 44 + TOP, reach: { x: 64, y: 58 } })),
      { x: TEA_LAMP.x + 8 + LEFT, y: 66 + TOP, reach: { x: 70, y: 50 } },
      { x: 152 + LEFT, y: 72 + TOP, reach: { x: 30, y: 22 } },
      { x: TINY_LIGHT.x + LEFT, y: TINY_LIGHT.y + 6 + TOP, reach: { x: 30, y: 18 } },
      { x: 408 + LEFT, y: 290 + TOP, reach: { x: 58, y: 40 } },
      { x: 616 + LEFT, y: 72 + TOP, reach: { x: 44, y: 34 }, when: save => has(save, 'works-door-crank') },
    ],
    paintLit: paintStationLit,
  },
} satisfies Partial<Record<RoomId, Place>>
