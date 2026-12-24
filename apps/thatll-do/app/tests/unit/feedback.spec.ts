import { flockOf, makeField } from '@ld/thatll-do-core'
import { describe, expect, it } from 'vitest'
import { closerAt, duskAt, gatePan, noteFor, shakeAt, watchForScatter } from '@/components/play/feedback'

const field = makeField(10, { gate: { x: 0.5, width: 1 } })
const DOG = { x: 195, y: 400 }

/** A flock with this many right beside the dog, and the rest far away. */
function flockWith(close: number, far: number) {
  return flockOf([
    ...Array.from({ length: close }, (_, i) => ({ x: DOG.x + 10 + i, y: DOG.y })),
    ...Array.from({ length: far }, (_, i) => ({ x: 20 + (i % 10) * 12, y: 200 + Math.floor(i / 10) * 12 })),
  ], field, DOG)
}

describe('noticing that they have scattered', () => {
  it('minds six at once in a big flock, and three in a small one', () => {
    expect(watchForScatter().look(flockWith(5, 95), 0, 0.02)).toBe(false)
    expect(watchForScatter().look(flockWith(6, 94), 0, 0.02)).toBe(true)
    expect(watchForScatter().look(flockWith(2, 8), 0, 0.02)).toBe(false)
    expect(watchForScatter().look(flockWith(3, 7), 0, 0.02)).toBe(true)
  })

  it('never minds fetching the last one', () => {
    expect(watchForScatter().look(flockWith(1, 0), 0, 0.02)).toBe(false)
  })

  it('says it once, until they have settled for a couple of seconds', () => {
    const watch = watchForScatter()
    const [close, calm] = [flockWith(8, 20), flockWith(0, 28)]
    expect(watch.look(close, 0, 0.02)).toBe(true)
    expect(watch.look(close, 0, 1)).toBe(false)
    expect(watch.look(calm, 0, 1)).toBe(false)
    expect(watch.look(close, 0, 0.02)).toBe(false)
    expect(watch.look(calm, 0, 2.1)).toBe(false)
    expect(watch.look(close, 0, 0.02)).toBe(true)
  })
})

describe('light and movement', () => {
  it('starts to get dark with a third of the time left, and is dark at the end', () => {
    const flock = flockWith(0, 3)
    const at = (seconds: number) => duskAt({ ...flock, seconds }, 100)
    expect(at(0)).toBe(0)
    expect(at(60)).toBe(0)
    expect(at(82.5)).toBeCloseTo(0.5)
    expect(at(100)).toBe(1)
    expect(duskAt({ ...flock, seconds: 900 }, null)).toBe(0)
  })

  it('shakes for a moment, by a few pixels, and then not at all', () => {
    for (let since = 0; since < 0.38; since += 0.02) {
      const { x, y } = shakeAt(since)!
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(6)
    }
    expect(shakeAt(0.4)).toBeUndefined()
    expect(shakeAt(Infinity)).toBeUndefined()
  })

  it('pulls the camera back, and leaves it there', () => {
    expect(closerAt(0)).toBeGreaterThan(closerAt(0.4))
    expect(closerAt(0.9)).toBe(0)
    expect(closerAt(Infinity)).toBe(0)
  })
})

it('has something useful to say at each stage', () => {
  expect(noteFor({ count: 172, home: 0, ram: false })).toBe('Push from behind, not from the side.')
  expect(noteFor({ count: 172, home: 0, ram: true })).toContain('ram')
  expect(noteFor({ count: 172, home: 100, ram: true })).toBe('Keep them moving.')
  expect(noteFor({ count: 172, home: 169, ram: true })).toBe('3 still out. Fetch them, or call it a day?')
  expect(noteFor({ count: 10, home: 9, ram: false })).toBe('One still out. Fetch it, or call it a day?')
})

it('shuts the gate on the side it is on', () => {
  expect(gatePan(makeField(10, { gate: { x: 0.5, width: 1 } }))).toBeCloseTo(0)
  expect(gatePan(makeField(10, { gate: { x: 0.25, width: 1 } }))).toBeLessThan(0)
})
