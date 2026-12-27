import type { Car } from '../art/pier/dodgems'
import type { Moment, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { paintCart, paintCartLit, paintDog, paintPinkMess, paintWisps } from '../art/pier/candyfloss'
import { paintBump, paintDodgem, paintDodgemsSign, paintDodgemsSignLit, paintNearBumper, RINK } from '../art/pier/dodgems'
import { PADDLES, paintGerald, paintHookGirl, paintPond, paintPondLit, paintPrizes } from '../art/pier/ducks'
import { paintHelterLit, paintHelterSkelter, paintSlider, WAY_DOWN } from '../art/pier/helter-skelter'
import { paintOrgan, paintOrganLit, paintTune } from '../art/pier/organ'
import { catSprite } from './common'
import { seeThrough, through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { isAbout, visitor } from './pier-people'
import { takeTurns } from './types'

/** Olwen's half of it: the organ, the ducks, the helter-skelter, the dodgems, and Kit's candyfloss. */

const plays = isIn('fair-organ-keys')
const organAt = { x: 398, feet: 128 }
const organ: Sprite[] = [
  { name: 'organ', ...organAt, part: 'fair-organ-keys', looks: look => paintOrgan(look !== 'broken', Number(look)), now: moment => plays(moment.save) ? String(takeTurns(moment, 4, 0.32)) : 'broken' },
  { name: 'organ-lit', ...organAt, isLit: true, breaksWith: 'fair-organ-keys', looks: look => paintOrganLit(Number(look)), now: moment => plays(moment.save) ? String(takeTurns(moment, 4, 0.32)) : null },
  { name: 'tune', x: 410, feet: 58, layer: 'over', breaksWith: 'fair-organ-keys', looks: look => paintTune(Number(look)), now: moment => plays(moment.save) ? String(takeTurns(moment, 3, 0.32)) : null },
  visitor('pier', 'listener', 3, 'up'),
]

const hasRings = isIn('hook-a-duck-rings')
const isSheHere = isAbout('pier', 'duck-girl')
const ducks: Sprite[] = [
  { name: 'pond', x: 397, feet: 210, alpha: seeThrough(25, 29, [8, 9]), part: 'hook-a-duck-rings', looks: look => paintPond(look.startsWith('rings'), Number(look.at(-1))), now: moment => `${hasRings(moment.save) ? 'rings' : 'bare'}/${takeTurns(moment, PADDLES, 0.42)}` },
  { name: 'gerald', x: 479, feet: 208, looks: paintGerald, now: ({ save, now, isCalm }) => `${hasRings(save) ? 'tie' : 'plain'}/${!isCalm && now % 5.2 < 0.18 ? 'shut' : 'open'}` },
  { name: 'pond-lit', x: 397, feet: 210, isLit: true, looks: look => paintPondLit(Number(look)), now: moment => String(takeTurns(moment, 2, 0.6)), alpha: seeThrough(25, 29, [8, 9]) },
  // It lies a little lower than it says, so the cat can be on top of it.
  { name: 'prizes', x: 351, feet: 192.6, looks: look => paintPrizes(Number(look)), now: moment => String(takeTurns(moment, 2, 1.1)), at: () => ({ x: 0, y: 16 }) },
  catSprite(351, 193.4),
  { name: 'duck-girl', x: 428, feet: 224, looks: { dipping: () => paintHookGirl(true), lifting: () => paintHookGirl(false) }, now: moment => isSheHere(moment.save) ? ['dipping', 'dipping', 'lifting'][takeTurns(moment, 3, 1.3)]! : null },
]

const hasMats = isIn('helter-skelter-hooks')
const helterAt = { x: 492, feet: 128 }
/** Two and a half seconds down, and a long climb back up the inside. */
const RIDE = { seconds: 9, down: 0.62 }
function sliderAt(moment: Moment) {
  const time = hasMats(moment.save) ? through(moment, RIDE.seconds) : null
  if (time === null || time > RIDE.down)
    return null
  return WAY_DOWN[Math.min(WAY_DOWN.length - 1, Math.floor(time / RIDE.down * WAY_DOWN.length))]!
}
const helterSkelter: Sprite[] = [
  { name: 'helter-skelter', ...helterAt, part: 'helter-skelter-hooks', looks: look => paintHelterSkelter(look.startsWith('mended'), Number(look.at(-1))), now: moment => `${hasMats(moment.save) ? 'mended' : 'broken'}/${takeTurns(moment, 2, 0.6)}` },
  { name: 'slider', x: helterAt.x, feet: helterAt.feet + 0.1, breaksWith: 'helter-skelter-hooks', looks: { slider: paintSlider }, now: moment => sliderAt(moment) ? 'slider' : null, at: moment => sliderAt(moment) ?? { x: 0, y: 0 } },
  { name: 'helter-lit', ...helterAt, isLit: true, looks: look => paintHelterLit(Number(look)), now: moment => String(takeTurns(moment, 2, 0.6)) },
]

const isGuarded = isIn('candyfloss-guard')
const candyfloss: Sprite[] = [
  still('pink-mess', 508, 236, paintPinkMess, { layer: 'floor', breaksWith: 'candyfloss-guard', now: whileIt(save => !isGuarded(save)) }),
  {
    name: 'cart',
    x: 524,
    feet: 208,
    part: 'candyfloss-guard',
    looks: look => paintCart(look.startsWith('mended'), Number(look.at(-1))),
    now: moment => `${isGuarded(moment.save) ? 'mended' : 'broken'}/${takeTurns(moment, 3, 0.18)}`,
    alpha: ({ you }) => you.x >= 32 && you.x <= 35 && you.y >= 7 && you.y <= 9 ? 0.45 : 1,
  },
  still('cart-lit', 524, 208, paintCartLit, { isLit: true, breaksWith: 'candyfloss-guard', now: whileIt(isGuarded) }),
  { name: 'wisps', x: 540, feet: 170, layer: 'over', breaksWith: 'candyfloss-guard', looks: look => paintWisps(Number(look)), now: moment => isGuarded(moment.save) ? null : String(takeTurns(moment, 4, 0.35)), alpha: () => 0.9 },
  { name: 'dog', x: 577, feet: 208, looks: look => paintDog(look.startsWith('pink'), Number(look.at(-1))), now: moment => `${isGuarded(moment.save) ? 'plain' : 'pink'}/${takeTurns(moment, 2, 0.28)}` },
]

const isDriving = isIn('dodgem-corner')
/** Whose turn it is where: how far along the rink, there and back. */
const LANES: { car: Car, feet: number, seconds: number, late: number }[] = [
  { car: 'teal', feet: 134, seconds: 11, late: 0 },
  { car: 'blue', feet: 153, seconds: 8.5, late: 3 },
  { car: 'seven', feet: 171, seconds: 9.5, late: 6 },
]
const ROOM = { from: RINK.x + 7, to: RINK.x + RINK.width - 41 }
/** Before she is mended they are all where they were left, and number seven is by herself. */
const PARKED: Record<Car, number> = { teal: ROOM.from + 2, blue: ROOM.from + 12, seven: ROOM.to - 8 }

function driveAt(moment: Moment, { car, seconds, late }: typeof LANES[number]) {
  const time = isDriving(moment.save) ? through(moment, seconds, late) : null
  if (time === null)
    return { x: PARKED[car], isLeft: car !== 'seven', bump: false }
  const isLeft = time >= 0.5
  const along = isLeft ? 2 - time * 2 : time * 2
  // Off the edge with a jolt, then slower and slower.
  const eased = along + Math.sin(along * Math.PI * 2) * 0.06
  return { x: Math.round(ROOM.from + (ROOM.to - ROOM.from) * eased), isLeft, bump: time % 0.5 < 0.035 }
}

const cars = LANES.flatMap((lane): Sprite[] => [
  {
    name: `car-${lane.car}`,
    x: 0,
    feet: lane.feet,
    ...lane.car === 'seven' && { part: 'dodgem-corner' },
    looks: (look) => {
      const [way, state, spark] = look.split('/')
      return paintDodgem(lane.car, { isLeft: way === 'left', isDriven: state === 'driven', isWhole: state !== 'broken', hasSpark: spark === '1' })
    },
    now: (moment) => {
      const isOn = isDriving(moment.save)
      const state = isOn ? 'driven' : lane.car === 'seven' ? 'broken' : 'parked'
      return `${driveAt(moment, lane).isLeft ? 'left' : 'right'}/${state}/${isOn ? takeTurns({ ...moment, now: moment.now + lane.late }, 2, 0.21) : 0}`
    },
    at: moment => ({ x: driveAt(moment, lane).x, y: 0 }),
  },
  {
    name: `bump-${lane.car}`,
    sheet: 'bump',
    ...lane.car === 'seven' && { breaksWith: 'dodgem-corner' },
    x: 0,
    feet: lane.feet + 0.2,
    looks: { bump: paintBump },
    now: moment => driveAt(moment, lane).bump ? 'bump' : null,
    at: (moment) => {
      const { x, isLeft } = driveAt(moment, lane)
      return { x: isLeft ? x + 27 : x - 8, y: -6 }
    },
  },
])

const signAt = { x: 622, feet: 112 }
const dodgems: Sprite[] = [
  { name: 'dodgems-sign', ...signAt, looks: look => paintDodgemsSign(Number(look)), now: moment => String(isDriving(moment.save) ? takeTurns(moment, 2, 0.45) : 0) },
  { name: 'dodgems-lit', ...signAt, isLit: true, looks: look => paintDodgemsSignLit(Number(look)), now: moment => isDriving(moment.save) ? String(takeTurns(moment, 2, 0.45)) : null },
  ...cars,
  still('near-bumper', RINK.x, RINK.y + RINK.height + 2, paintNearBumper),
  visitor('pier', 'queue', 5, 'right'),
  visitor('pier', 'queue-2', 1, 'right'),
]

export const rides: Sprite[] = [...organ, ...ducks, ...helterSkelter, ...candyfloss, ...dodgems]
