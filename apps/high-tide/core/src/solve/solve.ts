import type { Rng } from '@ld/utils/random/rng'
import type { BeachPlan, Scoop } from '../tide/types'
import { createRng } from '@ld/utils/random/rng'
import { SAND, SCOOPS } from '../tide/numbers'
import { runTide } from '../tide/water'

/** What the solver made of one number of scoops. */
export interface Solution { scoops: Scoop[], left: number }

export interface Answer {
  /** Fewest scoops found that leave half the castle, even with a shaky hand. The third star. */
  best: number
  solution: Solution
  /** Of twenty shaky-handed copies of the solution, the part that still leave half. */
  forgiving: number
}

export interface Effort { seeds: number, nudges: number }

/** The best of this many random scoops is a place to start, then its ends are moved about this many times. */
const USUAL: Effort = { seeds: 40, nudges: 260 }
const ENOUGH = 50
const SHAKES = 20
/** Any castle left at all is worth more than the longest tide that lost one. */
const LASTED = 10_000
/** A layout that only works to the nearest pixel is not one a person will find, so it does not count. */
const FORGIVING = 0.8
/** Comfortably saved. No need to look for better. */
const PLENTY = 78

const FIELD = { left: 4, right: 386, top: 150, bottom: 590 }
const round = (value: number) => Math.round(value * 10) / 10
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const acrossField = (value: number) => round(within(value, FIELD.left, FIELD.right))
const downField = (value: number) => round(within(value, FIELD.top, FIELD.bottom))

/** A scoop no longer than the game allows, and on the beach. */
function fit(scoop: Scoop): Scoop {
  const x1 = acrossField(scoop.x1)
  const y1 = downField(scoop.y1)
  const dx = scoop.x2 - x1
  const dy = scoop.y2 - y1
  const length = Math.sqrt(dx * dx + dy * dy)
  const part = length > SAND.longest - 0.2 ? (SAND.longest - 0.2) / length : 1
  return { dig: scoop.dig, x1, y1, x2: acrossField(x1 + dx * part), y2: downField(y1 + dy * part) }
}

const between = (rng: Rng, low: number, high: number) => low + rng.next() * (high - low)

/** Half of them near a castle, where people try first, and half anywhere. */
function anyScoop(rng: Rng, beach: BeachPlan): Scoop {
  const castle = beach.otherCastle && rng.next() < 0.5 ? beach.otherCastle : beach.castle
  const isNear = rng.next() < 0.6
  const x1 = isNear ? castle.x + between(rng, -110, 110) : between(rng, FIELD.left, FIELD.right)
  const y1 = isNear ? castle.y + between(rng, -150, beach.springs ? 110 : 40) : between(rng, FIELD.top, FIELD.bottom)
  return fit({ dig: rng.next() < 0.35, x1, y1, x2: x1 + between(rng, -70, 70), y2: y1 + between(rng, -70, 70) })
}

function nudge(rng: Rng, beach: BeachPlan, scoops: readonly Scoop[]): Scoop[] {
  const chosen = rng.int(0, scoops.length - 1)
  const roll = rng.next()
  const by = roll < 0.4 ? 8 : 30
  const move = () => between(rng, -by, by)
  return scoops.map((scoop, index) => {
    if (index !== chosen)
      return scoop
    if (roll > 0.92)
      return anyScoop(rng, beach)
    if (roll > 0.87)
      return { ...scoop, dig: !scoop.dig }
    const [dx, dy] = [move(), move()]
    if (roll > 0.6)
      return fit({ ...scoop, x1: scoop.x1 + dx, y1: scoop.y1 + dy, x2: scoop.x2 + dx, y2: scoop.y2 + dy })
    return rng.next() < 0.5 ? fit({ ...scoop, x1: scoop.x1 + dx, y1: scoop.y1 + dy }) : fit({ ...scoop, x2: scoop.x2 + dx, y2: scoop.y2 + dy })
  })
}

/** How well a layout does. One that loses is worth how long it lasted, so there is a slope to climb out of nothing. */
function worth(beach: BeachPlan, scoops: readonly Scoop[], toBeat: number): number {
  const tide = runTide(beach, scoops, Math.max(0, toBeat - LASTED))
  return tide.left > 0 ? LASTED + tide.left : tide.step
}

function improve(rng: Rng, beach: BeachPlan, before: readonly Scoop[], effort: Effort, isGoodEnough: (left: number) => boolean): Solution {
  let scoops: Scoop[] = [...before, anyScoop(rng, beach)]
  let value = worth(beach, scoops, 0)
  for (let seed = 1; seed < effort.seeds; seed++) {
    const next = [...before, anyScoop(rng, beach)]
    const nextValue = worth(beach, next, value)
    if (nextValue > value)
      [scoops, value] = [next, nextValue]
  }
  for (let step = 0; step < effort.nudges && !isGoodEnough(value - LASTED); step++) {
    const next = nudge(rng, beach, scoops)
    const nextValue = worth(beach, next, value)
    if (nextValue >= value)
      [scoops, value] = [next, nextValue]
  }
  return { scoops, left: Math.max(0, value - LASTED) }
}

/** The part of twenty slightly different copies that still leave half the castle: how near a person has to get. */
export function howForgiving(beach: BeachPlan, scoops: readonly Scoop[], shake = 5): number {
  const rng = createRng(`${beach.id} shaky`)
  let still = 0
  for (let copy = 0; copy < SHAKES; copy++) {
    const shaky = scoops.map(scoop => fit({ dig: scoop.dig, x1: scoop.x1 + between(rng, -shake, shake), y1: scoop.y1 + between(rng, -shake, shake), x2: scoop.x2 + between(rng, -shake, shake), y2: scoop.y2 + between(rng, -shake, shake) }))
    if (runTide(beach, shaky, ENOUGH).left >= ENOUGH)
      still++
  }
  return still / SHAKES
}

/** The best layout for each number of scoops, one more at a time, from `most` starts each. */
export function* solveUpwards(beach: BeachPlan, effort: Effort = USUAL, starts = 2): Generator<Solution> {
  let before: Solution = { scoops: [], left: runTide(beach, []).left }
  yield before
  for (let count = 1; count <= (beach.scoops ?? SCOOPS); count++) {
    let best: Solution | undefined
    for (let start = 0; start < starts; start++) {
      const rng = createRng(`${beach.id} ${count} ${start}`)
      // The first start builds on what worked with one fewer. The others drop a scoop from it first, to get unstuck.
      const kept = start === 0 || before.scoops.length < 2 ? before.scoops : before.scoops.filter((_, index) => index !== rng.int(0, before.scoops.length - 1))
      const base = kept.length === count - 1 ? kept : [...kept, anyScoop(rng, beach)]
      const found = improve(rng, beach, base, effort, left => left > PLENTY)
      if (!best || found.left > best.left)
        best = found
      if (best.left > PLENTY)
        break
    }
    before = best!
    yield before
  }
}

/** A layout that saves half the castle, and forgives a shaky hand. Undefined for one that does not. */
function check(beach: BeachPlan, scoops: Scoop[]): Answer | undefined {
  const { left } = runTide(beach, scoops)
  const forgiving = left >= ENOUGH ? howForgiving(beach, scoops) : 0
  return forgiving >= FORGIVING ? { best: scoops.length, solution: { scoops, left }, forgiving } : undefined
}

/**
 * Takes out any scoop the others can do without. Scoops are added one at a time and moved together, so one that mattered
 * early on can end up doing nothing, and a player would soon notice.
 */
export function withoutSpares(beach: BeachPlan, answer: Answer): Answer {
  const { scoops } = answer.solution
  const fewer = scoops.map((_, spare) => check(beach, scoops.filter((_, index) => index !== spare))).filter(found => found !== undefined)
  const [first, ...others] = fewer
  if (!first)
    return answer
  return withoutSpares(beach, others.reduce((best, next) => next.solution.left > best.solution.left ? next : best, first))
}

/** The fewest scoops that save half the castle. Undefined when the limit is not enough, so the beach is too hard. */
export function solve(beach: BeachPlan, effort: Effort = USUAL): Answer | undefined {
  for (const solution of solveUpwards(beach, effort)) {
    const answer = solution.left >= ENOUGH ? check(beach, solution.scoops) : undefined
    if (answer)
      return withoutSpares(beach, answer)
  }
  return undefined
}
