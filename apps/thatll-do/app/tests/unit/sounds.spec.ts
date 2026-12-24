import { flockOf, LAMB, makeField } from '@ld/thatll-do-core'
import { describe, expect, it } from 'vitest'
import { CALLS, patterSamples, samplesOf } from '@/lib/sounds/calls'
import { bleatIn, patterOf } from '@/lib/sounds/hear'

const field = makeField(100)
const spread = (count: number) => flockOf(Array.from({ length: count }, (_, i) => ({ x: 60 + (i % 20) * 14, y: 300 + Math.floor(i / 20) * 14 })), field, { x: 20, y: 600 })

describe('the noises', () => {
  for (const call of CALLS) {
    it(`${call} can be heard, does not crackle, and ends quietly`, () => {
      const samples = samplesOf(call)
      const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
      expect(loudest).toBeGreaterThan(0.05)
      expect(loudest).toBeLessThanOrEqual(1)
      expect(samples.every(Number.isFinite)).toBe(true)
      expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.05)
    })
  }

  it('the feet go round and round without a click', () => {
    const feet = patterSamples()
    expect(Math.abs(feet[0] - feet.at(-1)!)).toBeLessThan(0.1)
  })
})

describe('who bleats', () => {
  it('comes from the side the sheep is on, and sounds like what it is', () => {
    const lamb = flockOf([{ x: 10, y: 300, kind: LAMB }], field, { x: 200, y: 600 })
    const bleat = bleatIn(lamb, field, 0.1, () => 0)!
    expect(bleat.call).toBe('lamb')
    expect(bleat.pan).toBeLessThan(-0.5)
  })

  it('happens far more often when they are frightened', () => {
    let turn = 0
    const random = () => (turn++ * 0.61803) % 1
    const count = (frightened: boolean) => {
      const flock = spread(60)
      if (frightened)
        flock.fright.fill(1)
      return Array.from({ length: 600 }, () => bleatIn(flock, field, 0.1, random)).filter(Boolean).length
    }
    const calm = count(false)
    expect(calm).toBeGreaterThan(2)
    expect(count(true)).toBeGreaterThan(calm * 5)
  })
})

it('hears no feet when they stand still, and more the more there are', () => {
  const running = (many: number) => {
    const flock = spread(many)
    flock.vy.fill(-70)
    return patterOf(flock)
  }
  expect(patterOf(spread(100))).toBe(0)
  expect(running(10)).toBeGreaterThan(0)
  expect(running(100)).toBeGreaterThan(running(10))
  expect(running(300)).toBeLessThanOrEqual(1)
})
