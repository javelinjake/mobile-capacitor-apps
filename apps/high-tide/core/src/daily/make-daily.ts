import type { Rng } from '@ld/utils/random/rng'
import type { BeachPlan, Lump, Round } from '../tide/types'
import { createRng } from '@ld/utils/random/rng'
import { tidyLayouts } from '../solve/tidy-layouts'
import { WIDE } from '../tide/numbers'
import { runTide } from '../tide/water'

/** The one idea a daily beach is made round. */
export const TWISTS = ['rocks', 'rocks', 'dips', 'dips', 'rises', 'gully', 'leaning', 'double', 'quick', 'two castles', 'few scoops', 'river'] as const
export type Twist = typeof TWISTS[number]

/** What today’s beach says under its name. */
const TIPS: Record<Twist, readonly string[]> = {
  'rocks': ['Rocks never wear down. Start from one.', 'Sand between two rocks goes a long way.', 'The rocks do some of the work. Not all of it.'],
  'dips': ['Water likes a dip. Is yours in a good place?', 'The low bit fills up first.', 'Something’s been digging here already.'],
  'rises': ['The high ground sends water somewhere. See where.', 'A bit of a hill to hide behind.'],
  'gully': ['It all comes down the middle today.', 'One way in. It’s a big one.'],
  'leaning': ['One side gets the worst of it.', 'The wind’s round to the side today.'],
  'double': ['The waves come in twos.', 'Don’t relax after the first one.'],
  'quick': ['They’re coming in quickly today.', 'Not much time to drain in between.'],
  'two castles': ['Two castles. Look after both.', 'Somebody’s built a second one.'],
  'few scoops': ['You’ve got fewer scoops than usual.', 'Short of sand today. Spend it carefully.'],
  'river': ['There’s a river behind you as well.', 'Watch your back.'],
}

const between = (rng: Rng, low: number, high: number) => low + rng.next() * (high - low)
const whole = (rng: Rng, low: number, high: number) => Math.round(between(rng, low, high))
const tenth = (value: number) => Math.round(value * 10) / 10
const isApart = (stone: Round, others: readonly Round[], gap: number) => others.every(other => Math.hypot(stone.x - other.x, stone.y - other.y) > stone.r + other.r + gap)

/** Rocks in front of the castle, with room between them for a scoop. */
function placeRocks(rng: Rng, castles: readonly Round[], count: number): Round[] {
  const rocks: Round[] = []
  for (let attempt = 0; rocks.length < count && attempt < 60; attempt++) {
    const stone = { x: whole(rng, 35, WIDE - 35), y: whole(rng, 240, 440), r: whole(rng, 18, 36) }
    if (isApart(stone, castles, 24) && isApart(stone, rocks, 22))
      rocks.push(stone)
  }
  return rocks
}

function makeGully(rng: Rng, x: number): Lump[] {
  const dip = { x, y: 300, r: whole(rng, 85, 105), h: -tenth(between(rng, 0.5, 0.8)) }
  return [dip, { x: x - 145, y: 330, r: 120, h: 0.7 }, { x: x + 145, y: 330, r: 120, h: 0.7 }]
}

function makeLumps(rng: Rng, twist: Twist, castle: Round): Lump[] {
  const some = (count: number, low: number, high: number) => Array.from({ length: count }, () => ({ x: whole(rng, 30, WIDE - 30), y: whole(rng, 270, 480), r: whole(rng, 70, 125), h: tenth(between(rng, low, high)) }))
  if (twist === 'gully')
    return makeGully(rng, castle.x)
  if (twist === 'dips')
    return some(whole(rng, 1, 3), -1, -0.5)
  if (twist === 'rises')
    return some(whole(rng, 1, 2), 0.5, 0.9)
  if (twist === 'river')
    return []
  return rng.next() < 0.45 ? some(1, -0.7, 0.7).filter(({ h }) => Math.abs(h) > 0.2) : []
}

function makeWaves(rng: Rng, twist: Twist): number[] {
  const count = twist === 'double' ? 4 : whole(rng, 4, 6)
  const [first, last] = [between(rng, 1.3, 1.6), between(rng, 2.7, 3.2)]
  return Array.from({ length: count }, (_, index) => tenth(first + (last - first) * Math.sqrt(index / (count - 1))))
}

/** A beach nobody has tried yet. The same number and attempt always draw the same one. */
export function drawBeach(number: number, attempt: number, name: string): BeachPlan {
  const rng = createRng(`high-tide daily ${number}`).fork(attempt)
  const twist = TWISTS[number % TWISTS.length]!
  const isTwo = twist === 'two castles'
  const r = isTwo ? 36 : whole(rng, 40, 48)
  const castle = { x: isTwo ? whole(rng, 85, 130) : whole(rng, 110, WIDE - 110), y: whole(rng, 435, 490), r }
  const otherCastle = isTwo ? { x: castle.x + whole(rng, 150, 190), y: whole(rng, 435, 490), r } : undefined
  const castles = otherCastle ? [castle, otherCastle] : [castle]
  const rocks = twist === 'rocks' ? placeRocks(rng, castles, whole(rng, 2, 5)) : rng.next() < 0.3 ? placeRocks(rng, castles, 1) : []
  const lumps = makeLumps(rng, twist, castle)
  const riverX = castle.x < WIDE / 2 ? whole(rng, 260, 340) : whole(rng, 50, 130)
  return {
    id: `daily-${String(number + 1).padStart(3, '0')}`,
    name,
    tip: rng.pick(TIPS[twist]),
    slope: whole(rng, 33, 36) / 1000,
    castle,
    ...(otherCastle ? { otherCastle } : {}),
    waves: makeWaves(rng, twist),
    ...(lumps.length > 0 ? { lumps } : {}),
    ...(rocks.length > 0 ? { rocks } : {}),
    ...(twist === 'river' ? { springs: [{ x: riverX, y: 580, r: 16, flow: tenth(between(rng, 1.4, 2)) }] } : {}),
    ...(twist === 'leaning' ? { lean: rng.pick([-0.45, -0.4, 0.4, 0.45]) } : {}),
    ...(twist === 'double' ? { isDouble: true as const } : {}),
    ...(twist === 'quick' ? { isQuick: true as const } : {}),
    ...(twist === 'few scoops' ? { scoops: whole(rng, 5, 6) } : {}),
  }
}

const scaled = (plan: BeachPlan, by: number): BeachPlan => ({ ...plan, waves: plan.waves.map(wave => Math.round(wave * by * 20) / 20) })
const bestTidy = (plan: BeachPlan) => Math.max(...Object.values(tidyLayouts(plan)).map(scoops => runTide(plan, scoops).left))

/**
 * Turns the waves up or down until the obvious layouts nearly work but not quite. Undefined for a beach that cannot be
 * made so: one that floods from the first wave, or that saves itself.
 */
export function tuneWaves(plan: BeachPlan, aim = 45): BeachPlan | undefined {
  let [low, high] = [0.5, 2]
  for (let half = 0; half < 6; half++) {
    const middle = (low + high) / 2
    if (bestTidy(scaled(plan, middle)) > aim)
      low = middle
    else
      high = middle
  }
  const tuned = scaled(plan, (low + high) / 2)
  const tidy = bestTidy(tuned)
  const saves = runTide(tuned, []).left > 0
  return saves || tidy < 15 || tidy > 75 ? undefined : tuned
}
