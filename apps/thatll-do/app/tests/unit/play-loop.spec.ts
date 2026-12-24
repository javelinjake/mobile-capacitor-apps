import { findField, flockOf, openUp } from '@ld/thatll-do-core'
import { describe, expect, it, vi } from 'vitest'
import { createPlayLoop } from '@/components/play/play-loop'

const first = findField(1)!
const FRAME = 1000 / 60

function play(seconds: number | null = first.seconds) {
  return createPlayLoop({ ...openUp(first, 10, 'the same flock'), seconds })
}

/** Runs straight up the field for a while, on a screen that draws this many times a second. */
function runUp(framesASecond: number, seconds: number) {
  const loop = play()
  for (let frame = 0; frame < Math.ceil(framesASecond * seconds) + 1; frame++)
    loop.pass(1000 / framesASecond, { x: loop.flock.dog.x, y: 0 })
  return loop.flock
}

describe('keeping time', () => {
  // Without this, the dog would run faster on a better phone.
  it('puts every sheep in the same place at 60 and at 120 frames a second', () => {
    const slow = runUp(60, 2)
    const quick = runUp(120, 2)
    expect(quick.seconds).toBeCloseTo(slow.seconds, 1)
    // A frame either way at most, so within a stride of each other.
    for (let i = 0; i < slow.count; i++) {
      expect(Math.abs(quick.x[i] - slow.x[i])).toBeLessThan(4)
      expect(Math.abs(quick.y[i] - slow.y[i])).toBeLessThan(4)
    }
  })

  it('plays a twelfth of a second at most after a phone call', () => {
    const loop = play()
    loop.pass(60_000, null)
    expect(loop.flock.seconds).toBeLessThanOrEqual(5 / 60 + 1e-9)
  })
})

describe('how a field ends', () => {
  function withEverybodyHome(out: number) {
    const { field } = openUp(first, 10, 'home')
    const sheep = Array.from({ length: 10 }, (_, i) => i < out ? { x: 100 + i * 20, y: field.wallY + 200 } : { x: 170 + i * 8, y: 40 })
    return createPlayLoop({ field, flock: flockOf(sheep, field, { x: 20, y: field.height - 20 }), seconds: 60 })
  }

  it('is over the moment the last one is home', () => {
    const loop = withEverybodyHome(0)
    loop.pass(FRAME * 1.01, null)
    expect(loop.getTally()).toMatchObject({ home: 10, ending: 'home' })
  })

  it('is over at dusk, to the sixtieth of a second', () => {
    const loop = play(1)
    for (let frame = 0; frame < 200; frame++)
      loop.pass(FRAME * 3, null)
    expect(loop.getTally()).toMatchObject({ left: 0, ending: 'dusk' })
    expect(loop.flock.seconds).toBeCloseTo(1, 1)
  })

  it('is over when somebody says so, and says so once', () => {
    const loop = withEverybodyHome(2)
    const heard = vi.fn()
    loop.subscribe(heard)
    loop.callItADay()
    loop.callItADay()
    expect(loop.getTally()).toMatchObject({ home: 8, ending: 'thatll-do' })
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('has no dusk when there is no clock', () => {
    const loop = play(null)
    for (let frame = 0; frame < 60 * 70; frame++)
      loop.pass(FRAME, null)
    expect(loop.flock.seconds).toBeGreaterThan(first.seconds)
    expect(loop.getTally()).toMatchObject({ left: null, ending: null })
  })

  it('stops the clock when it is over, and lets them settle', () => {
    const loop = withEverybodyHome(2)
    loop.callItADay()
    const before = { seconds: loop.flock.seconds, y: loop.flock.y[5] }
    for (let frame = 0; frame < 60; frame++)
      loop.pass(FRAME, { x: 0, y: 0 })
    expect(loop.flock.seconds).toBe(before.seconds)
    expect(loop.flock.y[5]).not.toBe(before.y)
    expect(loop.getTally().home).toBe(8)
  })
})

describe('what is shown', () => {
  // The words on the screen would be drawn again sixty times a second.
  it('only says something changed when it did', () => {
    const loop = play()
    const heard = vi.fn()
    loop.subscribe(heard)
    const before = loop.getTally()
    for (let frame = 0; frame < 30; frame++)
      loop.pass(FRAME, null)
    expect(heard.mock.calls.length).toBeLessThanOrEqual(1)
    expect(before).toMatchObject({ home: 0, left: 60, ending: null })
  })
})
