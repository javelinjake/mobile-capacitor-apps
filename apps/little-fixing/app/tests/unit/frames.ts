import { act } from '@testing-library/react'
import { vi } from 'vitest'

/** Frames, and the clock they go by, that only go on when the test says so. */
export function heldFrames() {
  let now = 1000
  let asked = 0
  const frames = new Map<number, FrameRequestCallback>()
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((next) => {
    frames.set(++asked, next)
    return asked
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => void frames.delete(id))
  return {
    /** So many seconds of them, sixty each, or until something is so. */
    pass(seconds: number, isSo = () => false) {
      for (let gone = 0; gone < seconds && !isSo(); gone += 1 / 60) {
        now += 1000 / 60
        const due = [...frames.values()]
        frames.clear()
        act(() => due.forEach(next => next(now)))
      }
    },
  }
}
