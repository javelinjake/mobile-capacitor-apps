import type { Car, Loop, Pace, Steer, SteerChange } from '../types'
import { CARS } from '../car/numbers'
import { startCar, stepCar } from '../car/step-car'

/** Two minutes. Nothing longer is a real lap. */
export const LONGEST_LAP = 120 * 120
/** About thirty times what a careful lap needs. Stops anyone sending a megabyte. */
export const MOST_CHANGES = 4000

/** Steering as it came from outside: a list of whole steps going up, each with a direction that is new. */
export function readChanges(value: unknown): SteerChange[] | null {
  if (!Array.isArray(value) || value.length > MOST_CHANGES)
    return null
  let last = -1
  let steer: Steer = 0
  for (const change of value) {
    if (!Array.isArray(change) || change.length !== 2)
      return null
    const [step, next] = change as [unknown, unknown]
    if (typeof step !== 'number' || !Number.isInteger(step) || step <= last || step >= LONGEST_LAP)
      return null
    if ((next !== -1 && next !== 0 && next !== 1) || next === steer)
      return null
    last = step
    steer = next
  }
  return value as SteerChange[]
}

/**
 * Drives a lap again from what the thumbs did. Gives its time in steps, or null when that steering does not get round
 * in two minutes. `see` is called before the first step and after every one.
 */
export function replay(loop: Loop, changes: readonly SteerChange[], pace: Pace = 'normal', see?: (car: Car) => void): number | null {
  const numbers = CARS[pace]
  const car = startCar(loop, numbers)
  let next = 0
  let steer: Steer = 0
  see?.(car)
  while (!car.isDone) {
    if (car.t >= LONGEST_LAP)
      return null
    const change = changes[next]
    if (change && change[0] === car.t) {
      steer = change[1]
      next++
    }
    stepCar(car, loop, steer, numbers)
    see?.(car)
  }
  return car.t
}

/** Where a ghost is at every step, and when it reached each point of the track. */
export interface Trail {
  steps: number
  /** x, y and the way the nose points (hx, hy), four numbers to a step. */
  places: Float32Array
  /** The step at which it first got to each point. */
  reached: Int32Array
}

const NUMBERS_A_STEP = 4

/** Everything needed to draw a ghost and to say "0.14 up", worked out from its steering. */
export function trailOf(loop: Loop, changes: readonly SteerChange[], pace: Pace = 'normal'): Trail | null {
  const places: number[] = []
  const reached = new Int32Array(loop.points.length + 1).fill(-1)
  const steps = replay(loop, changes, pace, (car) => {
    places.push(car.x, car.y, car.hx, car.hy)
    noteReached(reached, car)
  })
  return steps === null ? null : { steps, places: Float32Array.from(places), reached }
}

/** Writes down when a car first gets to a point. It can pass several in one step, so it fills in any it skipped. */
export function noteReached(reached: Int32Array, car: Pick<Car, 'far' | 't'>) {
  for (let far = Math.min(car.far, reached.length - 1); far >= 0 && reached[far] === -1; far--)
    reached[far] = car.t
}

export interface Place { x: number, y: number, hx: number, hy: number }

/** Where a ghost is after so many steps. It waits at the line once it has finished. */
export function placeAt(trail: Trail, step: number): Place {
  const at = Math.min(Math.max(0, step), trail.steps) * NUMBERS_A_STEP
  const { places } = trail
  return { x: places[at]!, y: places[at + 1]!, hx: places[at + 2]!, hy: places[at + 3]! }
}

/**
 * The same lap driven more slowly, to take this many steps from start to finish. It is how the pace car gets round in
 * exactly a star's time.
 */
export function slowed(trail: Trail, steps: number): Trail {
  const rate = trail.steps / steps
  const places = new Float32Array((steps + 1) * NUMBERS_A_STEP)
  for (let step = 0; step <= steps; step++) {
    const whole = Math.floor(step * rate)
    const [before, after] = [placeAt(trail, whole), placeAt(trail, whole + 1)]
    const mid = (a: number, b: number) => a + (b - a) * (step * rate - whole)
    places.set([mid(before.x, after.x), mid(before.y, after.y), mid(before.hx, after.hx), mid(before.hy, after.hy)], step * NUMBERS_A_STEP)
  }
  return { steps, places, reached: trail.reached.map(step => Math.round(step / rate)) }
}
