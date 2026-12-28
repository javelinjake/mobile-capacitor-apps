import type { Car, Loop, Steer } from '../types'
import type { CarNumbers } from './numbers'
import { HALF_WIDTH, LOST_BEYOND, PUT_BACK_SPEED, STEPS_A_SECOND } from './numbers'

// The phone runs this to play and the server runs it to check, so it has to give the same answer to the last digit in
// every engine. Only + - * / and Math.sqrt, min, max and abs promise that. Lint fails anything else in this file.

const STEP = 1 / STEPS_A_SECOND
/** How far back and ahead along the track it looks for the car. Cutting across the middle is never found. */
const LOOK_BACK = 6
const LOOK_AHEAD = 10

/** Points the car down the track from one of its points, at a speed. */
function pointAlong(car: Car, loop: Loop, from: number, speed: number) {
  const { points } = loop
  const here = points[from]!
  const next = points[(from + 3) % points.length]!
  const dx = next[0] - here[0]
  const dy = next[1] - here[1]
  const length = Math.sqrt(dx * dx + dy * dy)
  car.x = here[0]
  car.y = here[1]
  car.hx = dx / length
  car.hy = dy / length
  car.vx = car.hx * speed
  car.vy = car.hy * speed
}

/** On the line and already rolling. */
export function startCar(loop: Loop, numbers: CarNumbers): Car {
  const car: Car = { x: 0, y: 0, hx: 1, hy: 0, vx: 0, vy: 0, steer: 0, at: 0, far: 0, off: 0, slide: 0, t: 0, isOnSand: false, isDone: false }
  pointAlong(car, loop, 0, numbers.start)
  return car
}

/** Finds the car on the bit of track just around it, and counts how far it has gone. */
function findOnTrack(car: Car, loop: Loop) {
  const { points } = loop
  const count = points.length
  let nearest = car.at
  let least = 1e12
  for (let k = -LOOK_BACK; k <= LOOK_AHEAD; k++) {
    const index = (car.at + k + count) % count
    const dx = car.x - points[index]![0]
    const dy = car.y - points[index]![1]
    const apart = dx * dx + dy * dy
    if (apart < least) {
      least = apart
      nearest = index
    }
  }
  let moved = nearest - car.at
  if (moved < -count / 2)
    moved += count
  if (moved > count / 2)
    moved -= count
  car.far += moved
  car.at = nearest
  car.off = Math.sqrt(least)
  car.isOnSand = car.off > HALF_WIDTH
}

/** Moves the car on by a 120th of a second. Changes the car it is given, because it runs thousands of times a lap. */
export function stepCar(car: Car, loop: Loop, want: Steer, numbers: CarNumbers) {
  car.steer += (want - car.steer) * Math.min(1, numbers.steerIn * STEP)
  findOnTrack(car, loop)

  // Turn the nose, with the first terms of sine and cosine, then make it one long again.
  const speed = Math.sqrt(car.vx * car.vx + car.vy * car.vy)
  const turn = car.steer * numbers.turn * STEP * Math.min(1, speed / 90) * (car.isOnSand ? 0.8 : 1)
  const cos = 1 - turn * turn / 2
  const sin = turn - turn * turn * turn / 6
  const hx = car.hx * cos - car.hy * sin
  const hy = car.hx * sin + car.hy * cos
  const length = Math.sqrt(hx * hx + hy * hy)
  car.hx = hx / length
  car.hy = hy / length

  // Split the speed into forwards and sideways. The tyres kill the sideways part, and that costs forwards.
  let forward = car.vx * car.hx + car.vy * car.hy
  let sideways = -car.vx * car.hy + car.vy * car.hx
  const grip = car.isOnSand ? numbers.sand : 1
  forward += (numbers.push * grip - forward * (numbers.push / numbers.top) * (car.isOnSand ? 1.6 : 1) - Math.abs(sideways) * numbers.slip) * STEP
  sideways -= sideways * Math.min(1, numbers.grip * grip * STEP)
  car.vx = forward * car.hx - sideways * car.hy
  car.vy = forward * car.hy + sideways * car.hx
  car.x += car.vx * STEP
  car.y += car.vy * STEP
  car.slide = sideways

  if (car.off > HALF_WIDTH + LOST_BEYOND)
    pointAlong(car, loop, car.at, PUT_BACK_SPEED)

  car.t++
  if (car.far >= loop.points.length)
    car.isDone = true
}
