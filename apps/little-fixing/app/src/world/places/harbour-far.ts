import type { Moment, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { paintBuoy, paintBuoyLit, paintCormorant, paintFarBoatsLit, paintMoonOnWater, paintSeal } from '../art/harbour/bits'
import { HARBOUR_PICTURE, paintHarbourWater, SEA_ENDS } from '../art/harbour/ground'
import { beamBox, BEAMS, paintBeam, paintLanternLit, paintLighthouse, paintLighthouseDoor } from '../art/harbour/lighthouse'
import { paintBigWheel, paintGates, paintGatesLit, paintGearbox, paintWheelBulbs, TURNS } from '../art/harbour/wheel'
import { paintFence } from '../art/kit/fences'
import { paintBoat } from '../art/kit/harbour-things'
import { bobs, isLightOn, through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns, untilMended } from './types'

/** What is over the water: the sea itself, the lighthouse and its light, and Olwen's end with the big wheel. */

/** How long the seal takes over one look at you, and where it is next. */
const SEAL = { seconds: 11, places: [{ x: 0, y: 0 }, { x: 150, y: 22 }, { x: 26, y: 132 }] }

export const sea: Sprite[] = [
  { name: 'sea', x: -HARBOUR_PICTURE.left, feet: SEA_ENDS, layer: 'floor', looks: { one: () => paintHarbourWater(0), two: () => paintHarbourWater(1) }, now: moment => ['one', 'two'][takeTurns(moment, 2, 0.9)]! },
  { name: 'moon', x: 440, feet: 54, isLit: true, looks: look => paintMoonOnWater(Number(look)), now: moment => String(takeTurns(moment, 3, 0.7)), alpha: () => 0.8 },
  { name: 'cormorant', x: 300, feet: 50, looks: { folded: () => paintCormorant('folded'), drying: () => paintCormorant('drying') }, now: moment => ['drying', 'drying', 'folded'][takeTurns(moment, 3, 2.6)]! },
  // Boats that can find their way home now.
  still('far-boats-lit', 274, -24, () => paintFarBoatsLit(540, 36, [[8, 22], [74, 8], [232, 14], [452, 10], [528, 26]]), { isLit: true, now: whileIt(isLightOn) }),
  still('dinghy', 646, 236, () => paintBoat({ hull: 'yellow', kind: 'rowing' }), { at: bobs(1.6, 0.4) }),
  still('buoy', 402, -6, paintBuoy, { at: bobs(1.1) }),
  // It has 15 more below, for its lamp on the water. On, off, on, off.
  still('buoy-lit', 402, 9, paintBuoyLit, { isLit: true, now: moment => takeTurns(moment, 2, 1.4) === 0 ? 'plain' : null, at: bobs(1.1) }),
  {
    // Up for a look at you, then down, then somewhere else.
    name: 'seal',
    x: 318,
    feet: 118,
    looks: { up: () => paintSeal('up'), blinking: () => paintSeal('blinking'), ring: () => paintSeal('ring') },
    now: (moment) => {
      const along = through(moment, SEAL.seconds)
      if (along === null)
        return 'up'
      return along < 0.04 ? 'ring' : along < 0.5 ? (along * 40 % 5 < 0.3 ? 'blinking' : 'up') : along < 0.55 ? 'ring' : null
    },
    at: ({ now, isCalm }) => isCalm ? { x: 0, y: 0 } : SEAL.places[Math.floor(now / SEAL.seconds) % SEAL.places.length]!,
  },
]

/** Where the lantern is, up the tower: the light starts here. */
export const LANTERN = { x: 600, y: -9 }
const tower = { x: 551, feet: 193 }
/** Seconds for the light to come from one side of you to the other, and how long it is round the back. */
const ROUND = { across: 9, behind: 3 }

/** Which way it points, from 0 to the last way there is, with bits in between. Null while it is round the back. Kept still, it lies out over the water. */
function beamAt({ now, isCalm }: Moment): number | null {
  if (isCalm)
    return 1
  const since = now % (ROUND.across + ROUND.behind)
  return since < ROUND.across ? since / ROUND.across * (BEAMS - 1) : null
}

/** Two of them, each a step apart and fading as the other comes up, so it glides instead of ticking. */
function beam(which: 0 | 1): Sprite {
  const indexOf = (moment: Moment) => {
    const at = beamAt(moment)
    if (at === null)
      return null
    const low = Math.floor(at)
    return low % 2 === which ? low : low + 1
  }
  return {
    name: `beam-${which}`,
    sheet: 'beam',
    x: LANTERN.x,
    feet: LANTERN.y,
    isLit: true,
    looks: look => paintBeam(Number(look)),
    now: (moment) => {
      const index = isLightOn(moment.save) ? indexOf(moment) : null
      return index === null || index > BEAMS - 1 ? null : String(index)
    },
    at: (moment) => {
      const { left, top, height } = beamBox(Math.min(BEAMS - 1, indexOf(moment) ?? 0))
      return { x: left, y: top + height }
    },
    alpha: moment => 1 - Math.min(1, Math.abs((beamAt(moment) ?? 0) - (indexOf(moment) ?? 0))),
  }
}

export const lighthouse: Sprite[] = [
  { name: 'lighthouse', ...tower, looks: { dark: () => paintLighthouse(false), lit: () => paintLighthouse(true) }, now: ({ save }) => isLightOn(save) ? 'lit' : 'dark' },
  { ...still('lantern-lit', tower.x, tower.feet, paintLanternLit), isLit: true, now: whileIt(isLightOn) },
  { name: 'lighthouse-door', x: 587, feet: 193.1, part: 'lighthouse-door-handle', looks: { broken: () => paintLighthouseDoor(false), mended: () => paintLighthouseDoor(true), cracked: () => paintLighthouseDoor(true, false) }, now: untilMended('lighthouse-door-handle'), cracked: () => 'cracked' },
  beam(0),
  beam(1),
]

const isTurning = isIn('big-wheel-gear')
const wheelAt = { x: 680, feet: 282 }
const gatesAt = { x: 638, feet: 303 }

export const pierEnd: Sprite[] = [
  // With its gear cracked it stops where it is. It does not go rusty again.
  { name: 'wheel', ...wheelAt, breaksWith: 'big-wheel-gear', cracked: () => '0', looks: look => look === 'still' ? paintBigWheel(false) : paintBigWheel(true, Number(look)), now: moment => isTurning(moment.save) ? String(takeTurns(moment, TURNS, 0.28)) : 'still' },
  { name: 'wheel-bulbs', ...wheelAt, isLit: true, looks: look => paintWheelBulbs(Number(look)), now: moment => isTurning(moment.save) ? String(takeTurns(moment, 2, 0.6)) : null },
  still('pier-rail', 704, 303, () => paintFence('seafront', 133)),
  { name: 'gates', ...gatesAt, looks: { 'shut': () => paintGates(false), 'open-0': () => paintGates(true, 0), 'open-1': () => paintGates(true, 1) }, now: moment => isTurning(moment.save) ? `open-${takeTurns(moment, 2, 0.6)}` : 'shut' },
  { name: 'gates-lit', ...gatesAt, isLit: true, looks: look => paintGatesLit(Number(look)), now: moment => isTurning(moment.save) ? String(takeTurns(moment, 2, 0.6)) : null },
  { name: 'gearbox', x: 719, feet: 304, part: 'big-wheel-gear', looks: look => look === 'broken' ? paintGearbox(false) : paintGearbox(true, Number(look)), now: moment => isTurning(moment.save) ? String(takeTurns(moment, 4, 0.2)) : 'broken' },
]
