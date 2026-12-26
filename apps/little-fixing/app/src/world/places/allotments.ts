import type { Light, RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { hasGotRound, weatherOn } from '@ld/little-fixing-core'
import { paintHeap, paintLavender, paintSteam } from '../art/allotments/beds'
import { paintDrill, paintRows } from '../art/allotments/drill'
import { CLOCK, paintClockFace, paintClockLit, paintGatesOpen, paintGatesShut, paintHand } from '../art/allotments/gates'
import { paintVents } from '../art/allotments/greenhouse'
import { AT, paintGround, paintGroundLit, PICTURE } from '../art/allotments/ground'
import { paintBee, paintCaughtHive, paintDeckchair, paintFlask, paintHive, paintSpacedHive, paintSwarm } from '../art/allotments/hives'
import { paintButt, paintHose, paintJoint, paintSprinkle, paintStandpipe } from '../art/allotments/hose'
import { paintCup, paintMarrowIn, paintRosette } from '../art/allotments/marrow'
import { paintButterfly, paintFootprints, paintFreeBox, paintGateLamp, paintGateLampLit } from '../art/allotments/odds'
import { paintCrow, paintScarecrow, SCARECROW } from '../art/allotments/scarecrow'
import { BOARDS, paintBeanRow, paintLongShadows, paintSunflowers } from '../art/allotments/shadows'
import { paintFence } from '../art/kit/fences'
import { paintFruitTree } from '../art/kit/nature'
import { paintBenchBack, paintBicycle, paintNoticeboard, paintSignpost, paintWheelbarrow, signpostWide } from '../art/kit/street-things'
import { benchSprite, catSprite } from './common'
import { takeTurns } from './types'

const isIn = (part: string) => ({ save }: Pick<Moment, 'save'>) => save.fitted[part] !== undefined

/** One look until the part is in, and then a few that take turns. `moves` is for a broken thing that will not keep still either. */
function mending(part: string, paint: (look: 'broken' | 'mended', frame: number) => HTMLCanvasElement, { broken = 1, mended = 1, seconds = 0.4 }: { broken?: number, mended?: number, seconds?: number } = {}): Pick<Sprite, 'part' | 'looks' | 'now'> {
  return {
    part,
    looks: (name) => {
      const [look, frame] = name.split('/') as ['broken' | 'mended', string]
      return paint(look, Number(frame))
    },
    now: (moment) => {
      const look = isIn(part)(moment) ? 'mended' : 'broken'
      return `${look}/${takeTurns(moment, look === 'mended' ? mended : broken, seconds)}`
    },
  }
}

/** Frames that take turns, for as long as something is so. */
function looping(paint: (frame: number) => HTMLCanvasElement, frames: number, seconds: number, isThere: (moment: Moment) => boolean = () => true): Pick<Sprite, 'looks' | 'now'> {
  return {
    looks: name => paint(Number(name)),
    now: moment => isThere(moment) ? String(takeTurns(moment, frames, seconds)) : null,
  }
}

const plain = (paint: () => HTMLCanvasElement): Pick<Sprite, 'looks'> => ({ looks: { plain: paint } })

const clock = { x: AT.arch.x + 26, feet: AT.arch.y + 2 + CLOCK.size }
const HAND = 'station-clock-hand'
const HOURS = 24
const MINUTES = 30

/** One hand of the station clock, twice: by day, and again over the lit face at night. */
function hands(hand: 'hour' | 'minute', now: (moment: Moment) => string | null): Sprite[] {
  const looks = (name: string) => paintHand(hand, Number(name) / (hand === 'hour' ? HOURS : MINUTES))
  const order = hand === 'hour' ? 0.02 : 0.03
  return [
    { name: `${hand}-hand`, sheet: hand, x: clock.x, feet: clock.feet + order, breaksWith: HAND, looks, now },
    { name: `${hand}-hand-lit`, sheet: hand, x: clock.x, feet: clock.feet + order, isLit: true, breaksWith: HAND, looks, now: moment => isIn(HAND)(moment) ? now(moment) : null },
  ]
}

const station: Sprite[] = [
  { name: 'clock', x: clock.x, feet: clock.feet, part: HAND, looks: { broken: () => paintClockFace('broken'), mended: () => paintClockFace('mended') }, now: moment => isIn(HAND)(moment) ? 'mended' : 'broken' },
  { name: 'clock-lit', x: clock.x, feet: clock.feet, isLit: true, breaksWith: HAND, ...plain(paintClockLit), now: moment => isIn(HAND)(moment) ? 'plain' : null },
  // Stuck at twenty to four, until you give it something to be stuck next to.
  ...hands('hour', moment => String(isIn(HAND)(moment) ? Math.floor(moment.save.minute % 720 / 720 * HOURS) : 7)),
  ...hands('minute', moment => isIn(HAND)(moment) ? String(Math.floor(moment.save.minute % 60 / 60 * MINUTES)) : null),
  { name: 'gates', x: AT.arch.x + 24, feet: 80, part: HAND, looks: { shut: paintGatesShut, open: paintGatesOpen }, now: moment => isIn(HAND)(moment) ? 'open' : 'shut', cracked: () => 'open' },
]

const seen = (scene: string) => ({ save }: Pick<Moment, 'save'>) => save.seen.includes(scene)
const fitz: Sprite[] = [
  { name: 'marrow', x: 279, feet: 264, ...mending('marrow-cradle', paintMarrowIn, { mended: 4, seconds: 0.5 }) },
  { name: 'rosette', x: 334, feet: 227, ...looping(paintRosette, 2, 0.6, isIn('marrow-cradle')) },
  { name: 'cup', x: 311, feet: 271, ...plain(paintCup), now: moment => isIn('marrow-cradle')(moment) && !seen('fitz-cup')(moment) ? 'plain' : null },
  { name: 'joint', x: 223, feet: 269, ...mending('hose-joint', paintJoint, { broken: 3, seconds: 0.14 }) },
  { name: 'hose', x: 206, feet: 271, layer: 'floor', breaksWith: 'hose-joint', looks: { broken: () => paintHose('broken'), mended: () => paintHose('mended') }, now: moment => isIn('hose-joint')(moment) ? 'mended' : 'broken' },
  { name: 'standpipe', x: 207, feet: 256, ...plain(paintStandpipe) },
  { name: 'sprinkle', x: 264, feet: 255, breaksWith: 'hose-joint', ...looping(paintSprinkle, 3, 0.14, isIn('hose-joint')) },
  { name: 'butt', x: 187, feet: 252, ...mending('water-butt-tap', paintButt, { broken: 4, mended: 2, seconds: 0.45 }) },
  benchSprite('allotments', 77, 254),
]

const pat: Sprite[] = [
  { name: 'drill', x: 230, feet: 161, ...mending('seed-drill-wheel', paintDrill) },
  { name: 'rows', x: 215, feet: 152, layer: 'floor', ...mending('seed-drill-wheel', paintRows, { mended: 2, seconds: 0.9 }) },
  { name: 'footprints', x: 66, feet: 322, layer: 'floor', ...plain(paintFootprints), now: ({ save }) => hasGotRound('seed-drill-wheel')(save) ? 'plain' : null },
  { name: 'vents', x: 40, feet: 92, breaksWith: 'vent-clips', looks: { shut: () => paintVents(false), open: () => paintVents(true) }, now: moment => isIn('vent-clips')(moment) ? 'open' : 'shut' },
]

const crows = { x: 520 - SCARECROW.middle, feet: 272 }
const wren: Sprite[] = [
  { name: 'scarecrow', ...crows, ...mending('scarecrow-hand', paintScarecrow, { mended: 3, seconds: 0.35 }) },
  // One found his hand, and gives it back a wave at a time. One has always shaken the other.
  { name: 'crow', x: 552, feet: 287, breaksWith: 'scarecrow-hand', ...looping(frame => paintCrow(frame === 1 ? 'waving' : 'standing'), 2, 0.7, isIn('scarecrow-hand')) },
  { name: 'crow-with-hand', x: 552, feet: 287, breaksWith: 'scarecrow-hand', ...plain(() => paintCrow('holding')), now: moment => isIn('scarecrow-hand')(moment) ? null : 'plain' },
  { name: 'crow-on-arm', x: 538, feet: 238, ...plain(() => paintCrow('standing')), at: ({ now, isCalm }) => ({ x: 0, y: isCalm || now % 3 > 0.8 ? 0 : -Math.round(Math.abs(Math.sin(now * 12))) }) },
]

const hive = (tile: number) => tile * 16 - 7
/** Out of the hive, down to the lavender, round it, and home. Always whole pixels. */
function errand(bee: number, { now, isCalm }: Moment) {
  const turn = ((isCalm ? 0 : now * 0.11) + bee / 7) % 1 * Math.PI * 2
  const reach = 34 + bee * 9
  return { x: Math.round(reach * (1 - Math.cos(turn)) / 2 + 5 * Math.sin(turn * 5 + bee)), y: Math.round(28 * (1 - Math.cos(turn)) + 9 * Math.sin(turn) + 2 * Math.sin(turn * 9)) }
}
const bees = Array.from({ length: 7 }, (_, bee): Sprite => ({
  name: `bee-${bee}`,
  sheet: 'bee',
  breaksWith: 'hive-spacers',
  x: hive(28) + 14,
  feet: 134,
  layer: 'over',
  ...looping(paintBee, 2, 0.08, isIn('hive-spacers')),
  at: moment => errand(bee, moment),
}))

const joyce: Sprite[] = [
  { name: 'spaced-hive', x: hive(28), feet: 144, ...mending('hive-spacers', paintSpacedHive, { mended: 2, seconds: 1.1 }) },
  { name: 'caught-hive', x: hive(31), feet: 160, ...mending('hive-roof-catch', paintCaughtHive, { broken: 2, mended: 2, seconds: 0.8 }) },
  { name: 'spare-hive', x: hive(34), feet: 144, ...plain(paintHive) },
  { name: 'swarm', x: hive(28) - 10, feet: 138, layer: 'over', breaksWith: 'hive-spacers', ...looping(paintSwarm, 7, 0.16, moment => !isIn('hive-spacers')(moment)) },
  ...bees,
  { name: 'lavender', x: 432, feet: 208, ...plain(paintLavender) },
  { name: 'deckchair', x: 556, feet: 174, ...plain(paintDeckchair) },
  { name: 'flask', x: 581, feet: 172, ...plain(paintFlask) },
]

/** A lantern on the near post at each of the two ways down. */
const gateLamps = [79, 553].flatMap((x, side): Sprite[] => [
  { name: `gate-lamp-${side}`, sheet: 'gate-lamp', x, feet: 498, ...plain(paintGateLamp) },
  { name: `gate-lamp-lit-${side}`, sheet: 'gate-lamp-lit', x, feet: 498, isLit: true, ...plain(paintGateLampLit) },
])

/** Cabbage whites, over the cabbages and the lavender for as long as it is light. */
const butterflies = [{ x: 478, feet: 298 }, { x: 474, feet: 190 }].map(({ x, feet }, one): Sprite => ({
  name: `butterfly-${one}`,
  sheet: 'butterfly',
  x,
  feet,
  layer: 'over',
  ...looping(paintButterfly, 2, 0.13 + one * 0.04, ({ lamps }) => lamps < 0.5),
  at: ({ now, isCalm }) => isCalm ? { x: 0, y: 0 } : { x: Math.round(26 * Math.sin(now * 0.5 + one * 2) + 5 * Math.sin(now * 1.7)), y: Math.round(14 * Math.sin(now * 0.8 + one) + 3 * Math.sin(now * 4)) },
}))

const everybody: Sprite[] = [
  // By the time the lamps are lit there is no sun to throw a shadow.
  { name: 'long-shadows', x: 0, feet: 512, layer: 'floor', ...plain(paintLongShadows), alpha: ({ lamps }) => 0.2 * (1 - lamps) },
  { name: 'beans', x: 80, feet: 348, ...plain(paintBeanRow) },
  { name: 'sunflowers', x: 212, feet: 350, ...plain(paintSunflowers) },
  ...butterflies,
  ...gateLamps,
  { name: 'signpost', x: 104 - signpostWide(BOARDS) / 2, feet: 432, ...plain(() => paintSignpost(BOARDS)) },
  { name: 'marrow-seat', x: 303, feet: 400, ...plain(paintBenchBack) },
  { name: 'compost', x: 367, feet: 449, ...plain(paintHeap) },
  { name: 'steam', x: 382, feet: 416, layer: 'over', ...looping(paintSteam, 3, 0.7) },
  // The cat is in the barrow: its feet are higher up the picture, so the barrow is drawn over them.
  catSprite(433, 438),
  { name: 'barrow', x: 428, feet: 448, ...plain(() => paintWheelbarrow()) },
  { name: 'noticeboard', x: 526, feet: 415, ...plain(paintNoticeboard) },
  { name: 'free-box', x: 594, feet: 463, ...plain(paintFreeBox) },
  { name: 'bicycle', x: 591, feet: 415, ...plain(() => paintBicycle()) },
  { name: 'apple-tree', x: 586, feet: 207, ...plain(() => paintFruitTree('apples')) },
  { name: 'fence-left', x: 14, feet: 496, ...plain(() => paintFence('boards', 30)) },
  { name: 'fence-middle', x: 84, feet: 496, ...plain(() => paintFence('boards', 472)) },
  { name: 'fence-right', x: 596, feet: 496, ...plain(() => paintFence('boards', 30)) },
]

/** The sun never gets high up here: what would be plain daylight is gold, and everybody's shadow is long. When it is behind a cloud it is like anywhere else. */
function lowSun(save: Save, light: Light): Light {
  if (['rain', 'fog', 'snow'].includes(weatherOn(save)))
    return light
  const { colour: [red, green, blue], lamps, shadows } = light
  return { colour: [red, Math.min(green, 236), Math.min(blue, 192)], lamps, shadows: lamps === 0 ? 2 : shadows }
}

const allotmentsPlace: Place = {
  paint: paintGround,
  paintLit: paintGroundLit,
  picture: PICTURE,
  bounds: { x: 0, y: -24, width: 640, height: 536 },
  hasWayOutBelow: true,
  light: lowSun,
  sprites: [...station, ...fitz, ...pat, ...wren, ...joyce, ...everybody],
  glows: [
    // The greenhouse is the brightest thing for a mile.
    { x: 216, y: 188, reach: { x: 92, y: 64 } },
    { x: 424, y: 108, reach: { x: 34, y: 34 } },
    { x: 472, y: 108, reach: { x: 34, y: 34 } },
    { x: 448, y: 292, reach: { x: 84, y: 56 } },
    { x: 302, y: 284, reach: { x: 46, y: 36 } },
    { x: 556, y: 178, reach: { x: 52, y: 42 } },
    { x: 738, y: 176, reach: { x: 38, y: 34 } },
    // Over the workbench, and at the two ways down.
    { x: 235, y: 280, reach: { x: 44, y: 36 } },
    { x: 212, y: 522, reach: { x: 58, y: 40 } },
    { x: 686, y: 522, reach: { x: 58, y: 40 } },
  ],
}

export const allotments = { allotments: allotmentsPlace } satisfies Partial<Record<RoomId, Place>>
