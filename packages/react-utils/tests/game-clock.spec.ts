import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGameClock } from '../src/game-clock'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('createGameClock', () => {
  it('stands still while paused and its timers wait out only what was left', () => {
    let page = 0
    const clock = createGameClock(() => page)
    const fired = vi.fn()
    clock.after(1000, fired)

    page = 400
    vi.advanceTimersByTime(400)
    clock.pause()
    expect(clock.paused()).toBe(true)

    // Ten seconds hidden: the game's clock does not move and the timer does not fire.
    page = 10_400
    vi.advanceTimersByTime(10_000)
    expect(clock.now()).toBe(400)
    expect(fired).not.toHaveBeenCalled()

    clock.resume()
    page = 10_999
    vi.advanceTimersByTime(599)
    expect(fired).not.toHaveBeenCalled()
    page = 11_000
    vi.advanceTimersByTime(1)
    expect(fired).toHaveBeenCalledOnce()
    expect(clock.now()).toBe(1000)
  })

  it('cancels a timer', () => {
    const clock = createGameClock(() => 0)
    const fired = vi.fn()
    const cancel = clock.after(100, fired)
    cancel()
    vi.advanceTimersByTime(1000)
    expect(fired).not.toHaveBeenCalled()
  })
})
