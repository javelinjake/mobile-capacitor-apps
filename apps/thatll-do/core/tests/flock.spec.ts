import { describe, expect, it } from 'vitest'
import { countHome, FIELDS, FLOCK, flockBy, flockOf, GROUND, makeField, openUp, stepFlock } from '../src'
import { createRobot, QUICK } from '../src/robot'
import { openField, wait } from './test-helpers'

/** Runs a field with the robot and looks at it after every step. */
function watch(id: number, seconds: number, look: (at: ReturnType<typeof openUp>) => void, dt = 1 / 60) {
  const at = openUp(FIELDS[id - 1], flockBy(id), `watched ${id}`)
  const robot = createRobot(QUICK)
  for (let i = 0; i < seconds / dt && countHome(at.flock) < at.flock.count; i++) {
    stepFlock(at.flock, at.field, robot.think(at.flock, at.field, dt), dt)
    look(at)
  }
  return at
}

describe('the flock', () => {
  it('parts two sheep that start on the same spot', () => {
    const field = openField()
    const flock = flockOf([{ x: 200, y: 400 }, { x: 200, y: 400 }], field, { x: 20, y: 600 })
    wait(flock, field, 2)
    expect(Math.hypot(flock.x[0] - flock.x[1], flock.y[0] - flock.y[1])).toBeGreaterThan(FLOCK.personal * 0.8)
  })

  it('moves the front of a packed two hundred within three seconds of a push at the back', () => {
    const field = makeField(200)
    const sheep = Array.from({ length: 200 }, (_, i) => ({ x: field.width / 2 + (i % 14 - 6.5) * 14, y: 600 + Math.floor(i / 14) * 14 }))
    const flock = flockOf(sheep, field, { x: field.width / 2, y: 600 + 15 * 14 + 20 })
    const front = () => Math.min(...flock.y)
    const before = front()
    for (let i = 0; i < 180; i++)
      stepFlock(flock, field, { x: flock.dog.x, y: flock.dog.y - 40 }, 1 / 60)
    expect(before - front()).toBeGreaterThan(20)
  })

  it('brings a stray back towards the rest when the dog is away', () => {
    const field = openField()
    const rest = Array.from({ length: 12 }, (_, i) => ({ x: 250 + (i % 4) * 14, y: 350 + Math.floor(i / 4) * 14 }))
    const flock = flockOf([{ x: 60, y: 560 }, ...rest], field, { x: 360, y: 600 })
    const away = () => Math.hypot(flock.x[0] - flock.x[5], flock.y[0] - flock.y[5])
    const before = away()
    wait(flock, field, 4)
    expect(away()).toBeLessThan(before - 60)
  })

  it('leaves room for the dog behind a sheep in every corner', () => {
    const field = openField()
    for (const [x, y] of [[8, 612], [382, 612], [8, 186], [382, 186]]) {
      const flock = flockOf([{ x, y }], field, { x: 195, y: 400 })
      wait(flock, field, 3)
      const besideHedge = Math.min(flock.x[0], field.width - flock.x[0])
      expect(besideHedge).toBeGreaterThan(GROUND.dogEdge + FLOCK.personal)
      if (y > 400)
        expect(field.height - flock.y[0]).toBeGreaterThan(GROUND.dogEdge + FLOCK.personal)
    }
  })

  it('stands still when nothing is happening', () => {
    const field = openField()
    const flock = flockOf([{ x: 200, y: 400 }, { x: 216, y: 400 }], field, { x: 20, y: 600 })
    wait(flock, field, 5)
    expect(Math.hypot(flock.vx[0], flock.vy[0])).toBeLessThan(1)
  })
})

// A gentle one, one with bushes, one with a stream and a wall, and one with a road.
describe.each([1, 5, 28, 29])('field %i, watched all the way', (id) => {
  it('never has a sheep in a wall, a stream or a bush, and never lets one back out', () => {
    const isHome = new Uint8Array(flockBy(id))
    let worst = 0
    watch(id, 40, ({ field, flock }) => {
      for (let i = 0; i < flock.count; i++) {
        const x = flock.x[i]
        const y = flock.y[i]
        if (isHome[i] && (!flock.home[i] || y > field.wallY))
          throw new Error(`Sheep ${i} came back out`)
        isHome[i] = flock.home[i]
        if (!(x >= 0 && x <= field.width && y >= 0 && y <= field.height))
          throw new Error(`Sheep ${i} left the field at ${x}, ${y}`)
        const isAtGate = x > field.gate[0] && x < field.gate[1]
        if (!isAtGate)
          worst = Math.max(worst, GROUND.wall - Math.abs(y - field.wallY))
        for (const { y: middle, half, ways } of field.crossings) {
          if (!ways.some(([from, to]) => x > from && x < to))
            worst = Math.max(worst, half - Math.abs(y - middle))
        }
        for (const bush of field.bushes)
          worst = Math.max(worst, bush.r - Math.hypot(x - bush.x, y - bush.y))
      }
    })
    // A thousandth of a unit is rounding, not a sheep in a wall.
    expect(worst).toBeLessThan(0.001)
  })

  it('has every sheep either out or home', () => {
    const { field, flock } = watch(id, 6, () => {})
    let out = 0
    for (let i = 0; i < flock.count; i++)
      out += !flock.home[i] && flock.y[i] > field.wallY - GROUND.wall ? 1 : 0
    expect(out + countHome(flock)).toBe(flock.count)
  })
})

describe('the car', () => {
  it('stops for sheep, beeps, and never touches one', () => {
    const { field, flock } = openUp({ name: '', lots: [{ x: 0.5, y: 0.52 }], road: { y: 0.52, every: 2 }, seconds: 60 }, 40, 1)
    let hasWaited = false
    for (let i = 0; i < 60 * 12; i++) {
      stepFlock(flock, field, { x: flock.dog.x, y: flock.dog.y }, 1 / 60)
      const { car } = flock
      if (!car)
        continue
      hasWaited ||= car.isWaiting && car.beeps > 0
      for (let s = 0; s < flock.count; s++)
        expect(Math.abs(flock.x[s] - car.x) < 25 && Math.abs(flock.y[s] - car.y) < 12).toBe(false)
    }
    expect(hasWaited).toBe(true)
  })
})
