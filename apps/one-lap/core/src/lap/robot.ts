import type { Car, Loop, Pace, QuickLaps, Steer, SteerChange } from '../types'
import { createRng } from '@ld/utils/random/rng'
import { CARS } from '../car/numbers'
import { startCar, stepCar } from '../car/step-car'

/**
 * A driver made of numbers. It looks a little way ahead and holds left, right or neither, the way a thumb would, and it
 * drives the same way every time. Only for making tracks and for tests: its sums are not the same on every phone.
 */
export interface Robot {
  /** How far ahead it looks when it is still, and how much further for each unit a second. */
  near: number
  look: number
  /** How far off its aim it lets the nose get before it does anything. */
  dead: number
  /** Steps between thinking. */
  every: number
  /** How often it drifts off instead of thinking, and for how many steps. It holds whatever it was holding. */
  drifts?: { chance: number, steps: number }
}

/** The three that drive every track before it is let into a season. */
export const ROBOTS = {
  quick: { near: 26, look: 0.20, dead: 0.05, every: 6 },
  ordinary: { near: 24, look: 0.18, dead: 0.07, every: 18, drifts: { chance: 0.03, steps: 40 } },
  firstGo: { near: 22, look: 0.15, dead: 0.10, every: 34, drifts: { chance: 0.25, steps: 62 } },
} as const satisfies Record<string, Robot>

function aim(car: Car, loop: Loop, robot: Robot): Steer {
  const { points } = loop
  const speed = Math.sqrt(car.vx * car.vx + car.vy * car.vy)
  const target = points[(car.at + Math.round((robot.near + speed * robot.look) / 6)) % points.length]!
  const dx = target[0] - car.x
  const dy = target[1] - car.y
  const angle = Math.atan2(car.hx * dy - car.hy * dx, car.hx * dx + car.hy * dy)
  return angle > robot.dead ? 1 : angle < -robot.dead ? -1 : 0
}

export interface RobotLap {
  /** Steps, or null for one that never got round. */
  steps: number | null
  changes: SteerChange[]
  /** The share of its steps spent on the sand. */
  onSand: number
}

const GIVES_UP_AFTER = 120 * 120

/** Drives one lap and writes down its steering. */
export function driveWithRobot(loop: Loop, robot: Robot = ROBOTS.quick, pace: Pace = 'normal'): RobotLap {
  const numbers = CARS[pace]
  const car = startCar(loop, numbers)
  const changes: SteerChange[] = []
  let steer: Steer = 0
  let onSand = 0
  const { next: roll } = createRng(loop.points.length)
  let away = 0
  while (!car.isDone && car.t < GIVES_UP_AFTER) {
    if (car.t % robot.every === 0 && car.t >= away) {
      if (robot.drifts && roll() < robot.drifts.chance)
        away = car.t + robot.drifts.steps
      const next = aim(car, loop, robot)
      if (next !== steer) {
        changes.push([car.t, next])
        steer = next
      }
    }
    stepCar(car, loop, steer, numbers)
    if (car.isOnSand)
      onSand++
  }
  return { steps: car.isDone ? car.t : null, changes, onSand: onSand / car.t }
}

/** The laps a track's star times and pace car come from, or null for one the quick robot cannot get round. */
export function quickLapsOf(loop: Loop): QuickLaps | null {
  const [normal, slower] = (['normal', 'slower'] as const).map(pace => driveWithRobot(loop, ROBOTS.quick, pace))
  if (normal!.steps === null || slower!.steps === null)
    return null
  return { normal: { steps: normal!.steps, changes: normal!.changes }, slower: { steps: slower!.steps, changes: slower!.changes } }
}
