import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGameClock } from '@/features/game/components/game-clock'

/** The game clock stands still while the app is in the background, so a round is not lost there. */
describe('createGameClock', () => {
  let page = 0
  const read = () => page

  beforeEach(() => {
    vi.useFakeTimers()
    page = 1000
  })
  afterEach(() => vi.useRealTimers())

  it('runs with the page clock, and stands still while paused', () => {
    const clock = createGameClock(read)
    const start = clock.now()
    page += 300
    expect(clock.now() - start).toBe(300)

    clock.pause()
    page += 60_000
    expect(clock.now() - start).toBe(300)

    clock.resume()
    page += 200
    expect(clock.now() - start).toBe(500)
  })

  it('holds a timer while paused and fires it after only what was left of its wait', () => {
    const clock = createGameClock(read)
    const run = vi.fn()
    clock.after(800, run)

    page += 500
    vi.advanceTimersByTime(500)
    clock.pause()
    page += 10_000
    vi.advanceTimersByTime(10_000)
    expect(run).not.toHaveBeenCalled()

    clock.resume()
    vi.advanceTimersByTime(299)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(run).toHaveBeenCalledOnce()
  })

  it('cancels a timer', () => {
    const clock = createGameClock(read)
    const run = vi.fn()
    const cancel = clock.after(100, run)
    cancel()
    vi.advanceTimersByTime(1000)
    expect(run).not.toHaveBeenCalled()
  })
})

/** The 3-2-1 holds a game: it is drawn at once, but its clock starts on GO. */
describe('useGameClock under the countdown', () => {
  it('stands still while held, then runs from where it was made', async () => {
    const { createElement } = await import('react')
    const { renderHook } = await import('@testing-library/react')
    const { useGameClock } = await import('@/features/game/components/game-clock')
    const { PlayHoldContext } = await import('@/features/game/components/play-hold')
    let page = 5000
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => page)
    let held = true
    const { result, rerender } = renderHook(() => useGameClock(), {
      wrapper: ({ children }) => createElement(PlayHoldContext, { value: held }, children),
    })
    const start = result.current.now()
    page += 1950
    expect(result.current.now()).toBe(start)

    held = false
    rerender()
    page += 400
    expect(result.current.now() - start).toBe(400)
    spy.mockRestore()
  })
})
