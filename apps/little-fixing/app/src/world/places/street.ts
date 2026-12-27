import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from './types'
import { hasGotRound, isMusicOut, openPitch, pitchToday, rooms, village } from '@ld/little-fixing-core'
import { paintFence } from '../art/kit/fences'
import { paintSmoke } from '../art/kit/signs'
import { paintBin, paintSignpost, paintStreetLamp, paintTramStop, streetLampGlow, streetLampLit } from '../art/kit/street-things'
import { picture } from '../art/paint'
import { hutLights } from '../art/street/beach'
import { paintGreenhouse, paintGreenhouseLit } from '../art/street/greenhouse'
import { paintGround } from '../art/street/ground'
import { BEACH_STEPS, STREET_PICTURE, STRIPS } from '../art/street/layout'
import { OLD_NAME, paintRow, paintShop, paintShopLit, paintWorksDoorLit, paintWorksDoorOpen, paintWornName, rowLit, SHOP } from '../art/street/row'
import { paintStreetSea } from '../art/street/sea'
import { paintLadder, paintVillageSign, paintVillageSignLit } from '../art/street/sign'
import { paintStepTable } from '../art/street/step-stall'
import { laneArch, paintBarrier, paintBrokenPath, paintBusStop, paintCafeTable, paintCone, paintFlowerTub, paintGloveLamp, paintLaneGate, paintLensBench, paintLetterbox, paintNotes, paintRing, paintSeaTelescope, paintSleepyBicycle, paintTeaBoard, paintTomatoes } from '../art/street/things'
import { paintTram, paintTramLit } from '../art/street/tram'
import { alongTheSand } from './beach-ways'
import { onShow } from './pier-stall'
import { beach, HUTS_AT } from './street-beach'
import { birds } from './street-birds'
import { litPuddles } from './street-puddles'
import { AT_THE_STOP, createTramClock, isBehindTram, isGone } from './street-tram'
import { takeTurns, untilMended } from './types'

const { left: LEFT, width, height } = STREET_PICTURE
const { railings: RAILINGS } = STRIPS

const isShut = (to: RoomId) => (save: Save) => Boolean(rooms.street.doors.find(door => door.to.room === to)?.shut?.(save))
const isIn = (part: string) => (save: Save) => save.fitted[part] !== undefined
const isYours = (save: Save) => !isShut('shop')(save)

/** One thing that never changes. */
const still = (name: string, x: number, feet: number, paint: () => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite => ({ name, x, feet, looks: { plain: paint }, ...more })
/** There only while something is so. */
const whileIt = (is: (save: Save) => boolean) => ({ save }: Moment) => is(save) ? 'plain' : null
/** Tall boards you can walk behind: half there while you do. */
const seeThrough = (from: number, to: number, rows: readonly number[]) => ({ you }: Moment) => you.x >= from && you.x <= to && rows.includes(you.y) ? 0.45 : 1

/** By the kerb, then along the railings. The one by the tram stop has a glove on it. */
const LAMPS = [
  { name: 'lamp-lane', x: 113, feet: 208 },
  { name: 'lamp-green', x: 321, feet: 208 },
  { name: 'lamp-flats', x: 529, feet: 208 },
  { name: 'lamp-home', x: 49, feet: 320 },
  { name: 'lamp-bench', x: 241, feet: 320 },
  { name: 'lamp-stop', x: 433, feet: 320 },
  { name: 'lamp-harbour', x: 625, feet: 320 },
]

const lamps = LAMPS.map(({ name, x, feet }): Sprite => name === 'lamp-stop'
  ? still(name, x, feet, paintGloveLamp)
  : still(name, x, feet, paintStreetLamp, { sheet: 'lamp' }))

const signAt = { x: 352, feet: 161 }
const villageSign: Sprite[] = [
  {
    name: 'village-sign',
    ...signAt,
    part: 'missing-f',
    looks: name => paintVillageSign(name as 'broken' | 'mended' | 'shining'),
    now: (moment) => {
      const look = untilMended('missing-f')(moment)
      return look === 'mended' && takeTurns(moment, 9, 0.35) === 8 ? 'shining' : look
    },
  },
  { ...still('village-sign-lit', signAt.x, signAt.feet, paintVillageSignLit), isLit: true, breaksWith: 'missing-f', now: whileIt(isIn('missing-f')) },
  still('ladder', 359, 163, paintLadder, { breaksWith: 'missing-f', now: whileIt(save => !isIn('missing-f')(save)) }),
]

const clock = createTramClock()
const tramAlpha = (moment: Moment) => isBehindTram(moment.you, clock(moment)) ? 0.4 : 1
const tram: Sprite[] = [
  {
    name: 'tram',
    ...AT_THE_STOP,
    part: 'tram-lever',
    looks: { broken: () => paintTram('broken'), mended: () => paintTram('mended'), cracked: () => paintTram('cracked') },
    now: moment => isGone(clock(moment)) ? null : untilMended('tram-lever')(moment),
    // It still runs. Len has a way with what is left of the lever.
    cracked: moment => isGone(clock(moment)) ? null : 'cracked',
    at: moment => ({ x: clock(moment), y: 0 }),
    alpha: tramAlpha,
  },
  {
    // It has 8 more at the bottom, for the light on the road.
    ...still('tram-lit', AT_THE_STOP.x, AT_THE_STOP.feet + 8, paintTramLit),
    isLit: true,
    now: moment => isIn('tram-lever')(moment.save) && !isGone(clock(moment)) ? 'plain' : null,
    at: moment => ({ x: clock(moment), y: 0 }),
    alpha: tramAlpha,
  },
  still('tram-stop', 483, 288, () => paintTramStop('Tram'), { alpha: seeThrough(30, 32, [15, 16]) }),
]

const doorways: Sprite[] = [
  {
    name: 'letterbox',
    x: 60,
    feet: 163,
    part: 'letterbox-flap',
    looks: name => paintLetterbox(name as 'broken' | 'mended' | 'snapping'),
    now: (moment) => {
      const look = untilMended('letterbox-flap')(moment)
      // Up, and down, twice.
      return look === 'mended' && [12, 14].includes(takeTurns(moment, 16, 0.22)) ? 'snapping' : look
    },
  },
  {
    name: 'greenhouse',
    x: 126,
    feet: 163,
    part: 'vent-clips',
    looks: (name) => {
      const [look, eyes] = name.split('/') as ['broken' | 'mended' | 'breeze', string]
      return paintGreenhouse(look, eyes === 'blink')
    },
    now: (moment) => {
      const look = untilMended('vent-clips')(moment)
      const eyes = !moment.isCalm && moment.now % 3.7 < 0.16 ? 'blink' : 'open'
      return `${look === 'mended' && takeTurns(moment, 2, 0.8) === 1 ? 'breeze' : look}/${eyes}`
    },
  },
  { ...still('greenhouse-lit', 126, 163, paintGreenhouseLit), isLit: true },
  { name: 'lane-gate', x: 95, feet: 80, looks: { shut: () => paintLaneGate(false), open: () => paintLaneGate(true) }, now: ({ save }) => isShut('allotments')(save) ? 'shut' : 'open' },
  { name: 'shop', ...SHOP, looks: { 'to-let': () => paintShop('to-let'), 'yours': () => paintShop('yours') }, now: ({ save }) => isYours(save) ? 'yours' : 'to-let' },
  // 20 more at the bottom, for the light on the pavement.
  { ...still('shop-lit', SHOP.x, SHOP.feet + 20, paintShopLit), isLit: true, now: whileIt(isYours) },
  still('works-door', 652, 159, paintWorksDoorOpen, { now: whileIt(save => !isShut('works')(save)) }),
  { ...still('works-door-lit', 652, 175, paintWorksDoorLit), isLit: true, now: whileIt(save => !isShut('works')(save)) },
]

/** What turns up once something is mended, or comes round again. */
const turnsUp: Sprite[] = [
  still('tomatoes', 127, 175, paintTomatoes, { now: whileIt(hasGotRound('vent-clips')) }),
  still('worn-name', OLD_NAME.x, OLD_NAME.feet, paintWornName, { layer: 'floor', now: whileIt(isIn('works-door-crank')) }),
  {
    // Out of Mrs Lall's window, which she leaves open.
    name: 'tune',
    breaksWith: 'music-box-key',
    x: 433,
    feet: 141,
    layer: 'over',
    looks: frame => paintNotes(Number(frame)),
    now: moment => isMusicOut(village, moment.save) ? String(takeTurns(moment, 3, 0.55)) : null,
  },
]

/** Nobody has mended the path to the harbour since the tram stopped. */
const isPathShut = (save: Save) => !save.open.includes('harbour')
const harbourPath: Sprite[] = [178, 292].flatMap((feet, index) => [
  still(`broken-path-${index}`, 706, feet + 20, paintBrokenPath, { sheet: 'broken-path', layer: 'floor', now: whileIt(isPathShut) }),
  still(`barrier-${index}`, 700, feet + 14, paintBarrier, { sheet: 'barrier', now: whileIt(isPathShut) }),
])
/** And across the road, so it is plain that nothing goes that way. */
const roadShut: Sprite[] = [
  still('barrier-road', 700, 252, paintBarrier, { sheet: 'barrier', now: whileIt(isPathShut) }),
  ...[226, 274].map((feet, index) => still(`cone-${index}`, 708, feet, paintCone, { sheet: 'cone', now: whileIt(isPathShut) })),
]

/** Outside the post office on a Saturday, until there is a pier. Pat takes it in as soon as it is over. It stands on the tiles the map has it on. */
const stepStall: Sprite = {
  name: 'step-stall',
  x: 15,
  feet: 193,
  looks: (look) => {
    const [is, ...goods] = look.split('/')
    return paintStepTable(is === 'open', goods)
  },
  now: ({ save }) => {
    const pitch = pitchToday(save)
    if (pitch?.area !== 'street' || save.lastStall === save.day || save.minute >= pitch.closes)
      return null
    return openPitch(save) ? ['open', ...onShow(save)].join('/') : 'later'
  },
}

const puttingOut: Sprite[] = [
  stepStall,
  still('tea-board', 192, 174, paintTeaBoard),
  still('cafe-table', 209, 175, paintCafeTable),
  still('bicycle', 416, 174, paintSleepyBicycle),
  still('bus-stop', 592, 206, paintBusStop),
  still('bench', 271, 303, paintLensBench),
  still('bin', 353, 319, () => paintBin()),
  { name: 'telescope', x: 558, feet: 319, looks: { capped: () => paintSeaTelescope(true), uncapped: () => paintSeaTelescope(false) }, now: ({ save }) => hasGotRound('lens-gear')(save) ? 'uncapped' : 'capped' },
  still('signpost', 627, 320, () => paintSignpost([{ words: 'Harbour', way: 'right' }, { words: 'Home', way: 'left' }]), { alpha: seeThrough(39, 43, [18]) }),
  still('tub-steps', 191, 319, paintFlowerTub, { sheet: 'tub' }),
  still('tub-stop', 511, 319, paintFlowerTub, { sheet: 'tub' }),
]

/** Drips, a moment apart. */
const rings = [{ x: 224, feet: 188 }, { x: 358, feet: 189 }, { x: 72, feet: 226 }].map(({ x, feet }, index): Sprite => ({
  name: `ring-${index}`,
  sheet: 'ring',
  x,
  feet,
  layer: 'floor',
  looks: name => paintRing(Number(name)),
  now: moment => moment.isCalm ? null : ['0', '1', '2', null, null, null, null, null][takeTurns({ ...moment, now: moment.now + index * 0.9 }, 8, 0.22)]!,
}))

const smoke = [{ name: 'smoke-cafe', x: 178, feet: 55 }, { name: 'smoke-len', x: 332, feet: 55 }].map(({ name, x, feet }): Sprite => ({
  name,
  sheet: 'smoke',
  x,
  feet,
  layer: 'over',
  looks: frame => paintSmoke(Number(frame)),
  now: moment => String(takeTurns(moment, 3, 0.5)),
}))

const inPicture = (x: number, y: number) => ({ x: x + LEFT, y })
const windowGlow = (x: number, y: number, across: number, down: number) => ({ ...inPicture(x, y), reach: { x: across, y: down } })

const highStreet: Place = {
  picture: { x: -LEFT, y: 0, width, height },
  // A little past each end, so the first roof and the big door are whole, and more of the sea.
  bounds: { x: -16, y: 0, width: 44 * 16 + 48, height: 416 },
  paint: () => picture(width, height, (brush) => {
    brush.translate(LEFT, 0)
    paintGround(brush)
    laneArch(brush, 89, 82)
    paintRow(brush)
  }),
  paintLit: () => picture(width, height, (brush) => {
    brush.translate(LEFT, 0)
    rowLit(brush)
    for (const { x, feet } of LAMPS)
      streetLampLit(brush, x, feet)
    hutLights(brush, HUTS_AT.x, HUTS_AT.feet)
  }),
  glows: [
    ...LAMPS.map(({ x, feet }) => streetLampGlow(x + LEFT, feet)),
    windowGlow(226, 164, 46, 24),
    windowGlow(328, 140, 34, 26),
    windowGlow(22, 150, 34, 24),
    windowGlow(146, 144, 26, 26),
    windowGlow(472, 160, 26, 18),
    { ...windowGlow(384, 116, 44, 34), when: isIn('missing-f'), breaksWith: 'missing-f' },
    { ...windowGlow(576, 164, 56, 28), when: isYours },
    { ...windowGlow(672, 160, 40, 28), when: save => !isShut('works')(save) },
  ],
  sprites: [
    { name: 'sea', x: -LEFT, feet: height, layer: 'floor', looks: { one: () => paintStreetSea(0), two: () => paintStreetSea(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.9)]! },
    still('railings-left', -LEFT, RAILINGS, () => paintFence('seafront', LEFT + BEACH_STEPS.x - 3)),
    still('railings-right', BEACH_STEPS.x + BEACH_STEPS.width, RAILINGS, () => paintFence('seafront', width - LEFT - BEACH_STEPS.x - BEACH_STEPS.width)),
    ...doorways,
    ...villageSign,
    ...tram,
    ...harbourPath,
    ...roadShut,
    ...turnsUp,
    ...lamps,
    ...puttingOut,
    ...beach,
    ...alongTheSand,
    ...birds,
    ...rings,
    ...litPuddles(clock),
    ...smoke,
  ],
}

export const street = { street: highStreet } satisfies Partial<Record<RoomId, Place>>
