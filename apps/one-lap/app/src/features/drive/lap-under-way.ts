import type { Car, Loop, Pace, Place, Point, Steer, SteerChange } from '@ld/one-lap-core'
import { createFixedStep } from '@ld/game'
import { CARS, HALF_WIDTH, LONGEST_LAP, noteReached, startCar, stepCar, STEPS_A_SECOND } from '@ld/one-lap-core'

/** The most time one frame can be worth, in steps: a tenth of a second. After a longer stall the lap waits for you. */
const MOST_STEPS_A_FRAME = STEPS_A_SECOND / 10
/** Sliding faster than this leaves a mark. */
const LEAVES_A_MARK = 32
const MOST_MARKS = 160

/**
 * One lap, as it is driven. It moves in steps of a 120th of a second whatever the screen does, and writes down only when
 * the steering changes, which is all the server is ever sent.
 */
export interface LapUnderWay {
  readonly car: Readonly<Car>
  readonly changes: SteerChange[]
  /** The step it first got to each point of the track. */
  readonly reached: Int32Array
  readonly marks: Point[]
  /** It has gone on for two minutes, which is longer than a lap can be. */
  readonly isLost: boolean
  /** Moves on by the time since the last frame. `want` is asked at every step. */
  advance: (deltaMs: number, want: (step: number) => Steer) => void
  /** Where to draw the car: between the last two steps, so it glides on a screen that is not in time with them. */
  place: () => Place
  /** Which side of the road it is on, and how far out: 1 is the right-hand edge, -1 the left. */
  side: () => number
}

export function startLap(loop: Loop, pace: Pace): LapUnderWay {
  const numbers = CARS[pace]
  const car = startCar(loop, numbers)
  const clock = createFixedStep(1000 / STEPS_A_SECOND, MOST_STEPS_A_FRAME)
  const changes: SteerChange[] = []
  const reached = new Int32Array(loop.points.length + 1).fill(-1)
  const marks: Point[] = []
  let steer: Steer = 0
  let before: Place = { x: car.x, y: car.y, hx: car.hx, hy: car.hy }
  let between = 1
  noteReached(reached, car)

  function step(want: (step: number) => Steer) {
    if (car.isDone || car.t >= LONGEST_LAP)
      return
    const next = want(car.t)
    if (next !== steer) {
      changes.push([car.t, next])
      steer = next
    }
    before = { x: car.x, y: car.y, hx: car.hx, hy: car.hy }
    stepCar(car, loop, steer, numbers)
    noteReached(reached, car)
    if (car.t % 4 === 0 && Math.abs(car.slide) > LEAVES_A_MARK)
      marks.push([car.x, car.y])
    if (marks.length > MOST_MARKS)
      marks.shift()
  }

  return {
    car,
    changes,
    reached,
    marks,
    get isLost() {
      return !car.isDone && car.t >= LONGEST_LAP
    },
    advance(deltaMs, want) {
      between = clock.advance(deltaMs, () => step(want))
    },
    place() {
      // Being put back on the road is a jump, not a glide.
      const isJump = Math.abs(car.x - before.x) + Math.abs(car.y - before.y) > 12
      if (isJump || car.isDone)
        return car
      const mid = (a: number, b: number) => a + (b - a) * between
      return { x: mid(before.x, car.x), y: mid(before.y, car.y), hx: mid(before.hx, car.hx), hy: mid(before.hy, car.hy) }
    },
    side() {
      const { points } = loop
      const [x, y] = points[car.at]!
      const [nextX, nextY] = points[(car.at + 1) % points.length]!
      const across = (nextX - x) * (car.y - y) - (nextY - y) * (car.x - x)
      return Math.sign(across) * car.off / HALF_WIDTH
    },
  }
}
