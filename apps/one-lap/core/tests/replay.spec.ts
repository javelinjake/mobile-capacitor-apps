import type { Car, Steer, SteerChange } from '../src'
import { describe, expect, it } from 'vitest'
import { CARS, driveWithRobot, LONGEST_LAP, MOST_CHANGES, placeAt, readChanges, replay, ROBOTS, startCar, stepCar, trailOf } from '../src'
import { harbourHairpins } from './tracks'

describe('replaying a lap', () => {
  it('gives exactly the time the phone saw', () => {
    // A real track, and a robot that drives it and writes down its steering.
    const { steps, changes } = driveWithRobot(harbourHairpins)

    // Drive it again from the steering alone.
    const again = replay(harbourHairpins, changes)

    // The same number of steps, not nearly the same.
    expect(steps).not.toBeNull()
    expect(again).toBe(steps)
  })

  it('finishes in exactly the same spot', () => {
    const { changes } = driveWithRobot(harbourHairpins)
    const finishes: Car[] = []
    for (let go = 0; go < 2; go++)
      replay(harbourHairpins, changes, 'normal', car => void (car.isDone && finishes.push({ ...car })))
    expect(finishes).toHaveLength(2)
    expect(finishes[1]).toStrictEqual(finishes[0])
  })

  it('notices a car that grips a little better', () => {
    const { steps, changes } = driveWithRobot(harbourHairpins)
    const better = { ...CARS.normal, grip: 7.3 }
    const car = startCar(harbourHairpins, better)
    let next = 0
    let steer: Steer = 0
    while (!car.isDone && car.t < LONGEST_LAP) {
      if (changes[next]?.[0] === car.t)
        steer = changes[next++]![1]
      stepCar(car, harbourHairpins, steer, better)
    }
    expect(car.isDone && car.t === steps).toBe(false)
  })

  it('notices steering that was a tenth of a second out', () => {
    const { steps, changes } = driveWithRobot(harbourHairpins)
    const early = changes.map(([step, steer]): SteerChange => [Math.max(0, step - 12), steer])
    expect(replay(harbourHairpins, early)).not.toBe(steps)
  })

  it('keeps the slower car to its own time', () => {
    const quick = driveWithRobot(harbourHairpins, ROBOTS.quick, 'normal')
    const slower = driveWithRobot(harbourHairpins, ROBOTS.quick, 'slower')
    expect(replay(harbourHairpins, slower.changes, 'slower')).toBe(slower.steps)
    expect(slower.steps!).toBeGreaterThan(quick.steps! * 1.1)
  })
})

describe('a lap that is not one', () => {
  it('is no lap when it is not round in two minutes', () => {
    // Holding right the whole way: round and round on the sand.
    expect(replay(harbourHairpins, [[0, 1]])).toBeNull()
  })

  it('gets round with nobody steering, but far slower than a driver', () => {
    // Every time it is lost it is put back facing down the track. That is how the tested car works.
    const { steps } = driveWithRobot(harbourHairpins)
    expect(replay(harbourHairpins, [])!).toBeGreaterThan(steps! * 1.4)
  })

  it('does not finish by driving backwards over the line', () => {
    const car = startCar(harbourHairpins, CARS.normal)
    car.hx = -car.hx
    car.hy = -car.hy
    car.vx = -car.vx
    car.vy = -car.vy
    for (let i = 0; i < 240; i++)
      stepCar(car, harbourHairpins, 0, CARS.normal)
    expect(car.isDone).toBe(false)
    expect(car.far).toBeLessThan(1)
  })

  it('does not count cutting across the middle', () => {
    // Straight from the line towards the far side of the track, over the sand.
    const { points } = harbourHairpins
    const across = Math.floor(points.length / 2)
    const car = startCar(harbourHairpins, CARS.normal)
    let nearest = Number.POSITIVE_INFINITY
    let furthest = 0
    for (let i = 0; i < 120 * 30; i++) {
      const dx = points[across]![0] - car.x
      const dy = points[across]![1] - car.y
      const turn = car.hx * dy - car.hy * dx
      stepCar(car, harbourHairpins, turn > 5 ? 1 : turn < -5 ? -1 : 0, CARS.normal)
      nearest = Math.min(nearest, Math.sqrt(dx * dx + dy * dy))
      furthest = Math.max(furthest, car.far)
    }
    expect(car.isDone).toBe(false)
    expect(furthest).toBeLessThan(across)
    expect(nearest).toBeGreaterThan(100)
  })
})

describe('steering from outside', () => {
  it('takes a real lap', () => {
    const { changes } = driveWithRobot(harbourHairpins)
    expect(readChanges(JSON.parse(JSON.stringify(changes)))).toEqual(changes)
  })

  it.each([
    ['nothing', undefined],
    ['words', 'left'],
    ['steps out of order', [[20, 1], [10, 0]]],
    ['the same step twice', [[20, 1], [20, 0]]],
    ['half a step', [[1.5, 1]]],
    ['before the start', [[-1, 1]]],
    ['after two minutes', [[LONGEST_LAP, 1]]],
    ['a harder left', [[1, -2]]],
    ['the same way again', [[1, 1], [2, 1]]],
    ['too many', Array.from({ length: MOST_CHANGES + 1 }, (_, i) => [i, i % 2 === 0 ? 1 : 0])],
  ])('refuses %s', (_, value) => {
    expect(readChanges(value)).toBeNull()
  })
})

describe('a ghost', () => {
  it('starts on the line, ends where the lap did and reaches every point in between', () => {
    const { steps, changes } = driveWithRobot(harbourHairpins)
    const trail = trailOf(harbourHairpins, changes)!
    const start = startCar(harbourHairpins, CARS.normal)
    expect(trail.steps).toBe(steps)
    expect(placeAt(trail, 0).x).toBeCloseTo(start.x, 3)
    expect(placeAt(trail, steps! + 500)).toEqual(placeAt(trail, steps!))
    expect(trail.reached.at(-1)).toBe(steps)
    expect([...trail.reached].every((at, i, all) => i === 0 || at >= all[i - 1]!)).toBe(true)
  })
})
