import type { Moment, Sprite } from './types'
import { hasGotRound, isIn } from '@ld/little-fixing-core'
import { paintFlowerBoat, paintNotice, paintOldBuoy, paintPackedBicycle } from '../art/harbour/bits'
import { paintBong, paintCrab, paintFenders, paintFogBell, paintGreenBoat, paintNetInWater, paintNetRack, paintRedBoat } from '../art/harbour/boats'
import { chipShopLit, paintChipShop, paintGull, paintQueuePosts, paintSalt } from '../art/harbour/chips'
import { CABLES as CRANE_CABLES, craneLit, paintCrane, paintCrate } from '../art/harbour/crane'
import { LAMPS } from '../art/harbour/ground'
import { paintAnchor, paintBarrier, paintShelter } from '../art/harbour/market'
import { paintTideClock, TIDES } from '../art/harbour/office'
import { paintBarrel, paintBoatLit, paintBollard, paintLifebelt, paintLobsterPot, paintQuayCrate, paintRopeCoil } from '../art/kit/harbour-things'
import { paintSmoke } from '../art/kit/signs'
import { paintBenchBack, paintSignpost, paintStreetLamp, paintTramStop } from '../art/kit/street-things'
import { picture } from '../art/paint'
import { paintSeaTelescope } from '../art/street/things'
import { benchSprite, catSprite } from './common'
import { bobs, isRedBoatIn, seeThrough, through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns, untilMended } from './types'

/** What stands on the two quays: Noor's end up the steps, Mags's corner below it, the chips, and everything put down in between. */

/** `broken` until its part is in, then a loop of the looks named. */
function mended(part: string, looks: string[], seconds: number) {
  return (moment: Moment) =>
    isIn(part)(moment.save) ? looks[takeTurns(moment, looks.length, seconds)]! : 'broken'
}

/** High water was at 4:12 the day the hand went on, and the sea has kept to it. */
const HIGH_WATER = 4 * 60 + 12
const TIDE_TAKES = 12 * 60 + 25
const tideAt = (minute: number) => Math.round(((minute - HIGH_WATER + TIDE_TAKES) % TIDE_TAKES) / TIDE_TAKES * TIDES) % TIDES

/** The arm of the crane is here, and the crate goes along it. */
const ARM = { x: 292, y: 83 }
const LIFT = { seconds: 16, along: 34 }
/** Up, along, down, and back again: how long the cable is, and how far along the arm. */
function crateAt(moment: Moment): { cable: number, along: number } {
  const time = isIn('crane-switch')(moment.save) ? through(moment, LIFT.seconds) : null
  if (time === null)
    return { cable: 3, along: 0 }
  const [part, rest] = [Math.floor(time * 4), time * 4 % 1]
  const last = CRANE_CABLES.length - 1
  if (part === 0)
    return { cable: Math.round((1 - rest) * last), along: 0 }
  if (part === 1)
    return { cable: 0, along: Math.round(rest * LIFT.along) }
  return part === 2 ? { cable: Math.round(rest * last), along: LIFT.along } : { cable: last, along: Math.round((1 - rest) * LIFT.along) }
}

const craneAt = { x: 231, feet: 160 }

export const oldQuay: Sprite[] = [
  { name: 'notice', x: 181, feet: 110, looks: { up: () => paintNotice(true), gone: () => paintNotice(false) }, now: ({ save }) => hasGotRound('lens-gear')(save) ? 'gone' : 'up' },
  {
    name: 'tide-clock',
    x: 199,
    feet: 118,
    part: 'tide-clock-hand',
    looks: (look) => {
      const [hand, frame] = look.split('/').map(Number)
      return look === 'broken' ? paintTideClock(null) : paintTideClock(hand!, frame)
    },
    now: moment => isIn('tide-clock-hand')(moment.save) ? `${tideAt(moment.save.minute)}/${takeTurns(moment, 2, 0.9)}` : 'broken',
  },
  { name: 'fenders', x: 144, feet: 213, part: 'fender-plugs', looks: look => paintFenders(look !== 'broken', Number(look)), now: mended('fender-plugs', ['-1', '-1', '1', '-1', '4', '-1'], 0.7) },
  { name: 'crane', ...craneAt, part: 'crane-switch', looks: { broken: () => paintCrane(false), mended: () => paintCrane(true) }, now: untilMended('crane-switch') },
  still('crane-lit', craneAt.x, craneAt.feet, () => picture(124, 98, brush => craneLit(brush, 0, 0)), { isLit: true, breaksWith: 'crane-switch', now: whileIt(isIn('crane-switch')) }),
  {
    name: 'crate',
    x: ARM.x,
    feet: craneAt.feet + 0.1,
    part: 'crane-switch',
    looks: look => paintCrate(CRANE_CABLES[Number(look)]!),
    now: moment => String(crateAt(moment).cable),
    at: (moment) => {
      const { cable, along } = crateAt(moment)
      return { x: along, y: ARM.y + CRANE_CABLES[cable]! + 28 - craneAt.feet }
    },
  },
  still('dov-barrel', 1, 141, () => paintBarrel('fish')),
  still('dov-crate', 20, 131, () => paintQuayCrate('shut')),
  still('dov-coil', 40, 131, paintRopeCoil),
  still('dov-pot', 226, 142, paintLobsterPot),
]

const boatAt = { x: 82, feet: 269 }
const bellAt = { x: 57, feet: 288 }
const isBonging = (moment: Moment) => isIn('fog-bell-pad')(moment.save) && (through(moment, 6) ?? 1) < 0.34

export const magsCorner: Sprite[] = [
  { name: 'red-boat', ...boatAt, part: 'hatch-catch', looks: { broken: () => paintRedBoat(false), mended: () => paintRedBoat(true) }, now: moment => isRedBoatIn(moment.save) ? untilMended('hatch-catch')(moment) : null, at: bobs(1.3) },
  still('red-boat-lit', boatAt.x, boatAt.feet, paintBoatLit, { isLit: true, now: whileIt(isRedBoatIn), at: bobs(1.3) }),
  // The soup is on, once it stays in the pan.
  { name: 'soup-steam', breaksWith: 'hatch-catch', x: 88, feet: 233, layer: 'over', looks: look => paintSmoke(Number(look)), now: moment => isIn('hatch-catch')(moment.save) && isRedBoatIn(moment.save) ? String(takeTurns(moment, 3, 0.6)) : null, alpha: () => 0.8 },
  { name: 'net-rack', x: 175, feet: 288, part: 'net-floats', looks: { broken: () => paintNetRack(false), mended: () => paintNetRack(true) }, now: untilMended('net-floats') },
  { name: 'net', x: 145, feet: 269, layer: 'floor', part: 'net-floats', looks: look => paintNetInWater(look.startsWith('mended'), Number(look.at(-1))), now: moment => `${untilMended('net-floats')(moment)}/${takeTurns(moment, 2, 0.8)}` },
  {
    // On the heap of net until it is a net again. Then three feet of wall, and he walks up and down it.
    name: 'crab',
    breaksWith: 'net-floats',
    x: 190,
    feet: 288.2,
    looks: look => paintCrab(Number(look)),
    now: moment => String(takeTurns(moment, 2, isIn('net-floats')(moment.save) ? 0.22 : 0.7)),
    at: (moment) => {
      if (!isIn('net-floats')(moment.save))
        return { x: 0, y: -10 }
      return { x: 64 + Math.round(Math.sin((moment.isCalm ? 0 : moment.now) * 0.5) * 9), y: -85 }
    },
  },
  { name: 'fog-bell', ...bellAt, part: 'fog-bell-pad', looks: look => look === 'broken' ? paintFogBell(false) : paintFogBell(true, Number(look) as -1 | 0 | 1), now: moment => !isIn('fog-bell-pad')(moment.save) ? 'broken' : isBonging(moment) ? ['-1', '0', '1', '0'][takeTurns(moment, 4, 0.25)]! : '0' },
  { name: 'bong', breaksWith: 'fog-bell-pad', x: bellAt.x - 7, feet: 274, layer: 'over', looks: look => paintBong(Number(look)), now: moment => isBonging(moment) ? String(takeTurns(moment, 3, 0.17)) : null },
  still('pots-one', 14, 318, paintLobsterPot),
  still('pots-two', 26, 319.5, paintLobsterPot, { at: () => ({ x: 0, y: 1 }) }),
  still('pots-three', 12, 335, paintLobsterPot),
  still('nets-crate', 158, 290, () => paintQuayCrate('fish')),
]

export const chips: Sprite[] = [
  // Nobody can get behind it, so it lies with the sea, and the salt and the gull go on top.
  still('chip-shop', 204, 304, paintChipShop, { layer: 'floor' }),
  still('chip-shop-lit', 204, 304, () => picture(88, 76, brush => chipShopLit(brush, 0, 0)), { isLit: true }),
  { name: 'chip-smoke', x: 218, feet: 236, layer: 'over', looks: look => paintSmoke(Number(look)), now: moment => String(takeTurns(moment, 3, 0.5)) },
  { name: 'salt', x: 240, feet: 288, part: 'salt-shaker-lid', looks: { broken: () => paintSalt(false), mended: () => paintSalt(true), shaking: () => paintSalt(true, true) }, now: mended('salt-shaker-lid', ['mended', 'mended', 'mended', 'mended', 'shaking', 'mended', 'shaking', 'mended'], 0.3) },
  { name: 'gull', x: 266, feet: 239, looks: { standing: () => paintGull('standing'), looking: () => paintGull('looking') }, now: moment => ['standing', 'looking', 'looking'][takeTurns(moment, 3, 1.7)]! },
  catSprite(270, 320),
  { name: 'queue-posts', x: 239, feet: 336, part: 'queue-post-tops', looks: look => paintQueuePosts(look !== 'broken', Number(look)), now: mended('queue-post-tops', ['-1', '-1', '-1', '1', '-1', '1'], 0.5) },
]

export const longQuay: Sprite[] = [
  still('green-boat', 404, 208, paintGreenBoat, { at: bobs(1.5, 0.6) }),
  still('green-boat-lit', 404, 208, paintBoatLit, { isLit: true, at: bobs(1.5, 0.6) }),
  still('jetty-rope', 354, 143, paintRopeCoil),
  // He thinks it is a nest.
  { ...still('jetty-gull', 356, 143.1, () => paintGull('looking')), at: () => ({ x: 0, y: -5 }) },
  still('seat', 431, 288, () => paintBenchBack()),
  still('lifebelt', 480, 288, paintLifebelt),
  still('shelter', 572, 300, paintShelter),
  benchSprite('harbour', 588, 304),
  still('anchor', 366, 352, paintAnchor, { alpha: seeThrough(23, 24, [18, 19]) }),
  still('sign', 47, 367, () => paintSignpost([{ words: 'Pier', way: 'right' }, { words: 'Lighthouse', way: 'right' }])),
  still('tram-stop', 163, 367, () => paintTramStop(), { alpha: seeThrough(10, 12, [20, 21]) }),
  still('telescope', 526, 47, () => paintSeaTelescope(false)),
  ...LAMPS.map(([x, feet], index): Sprite => still(`lamp-${index}`, x, feet, paintStreetLamp, { sheet: 'lamp' })),
  ...([[130, 287], [470, 287], [273, 189]] as const).map(([x, feet], index): Sprite => still(`bollard-${index}`, x, feet, () => paintBollard(index === 2))),
  still('bicycle', 144, 431, paintPackedBicycle),
  still('old-buoy', 399, 431, paintOldBuoy),
  still('flower-boat', 592, 431, paintFlowerBoat),
  // The road goes on for trams, and stops for you.
  still('barrier', 754, 431, paintBarrier),
]
