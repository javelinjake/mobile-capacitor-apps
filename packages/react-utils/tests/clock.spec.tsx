// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countdownState, serverOffset, useCountdown, useNow, useServerNow } from '../src/clock'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const start = Date.parse('2026-12-01T12:00:00.000Z')

describe('serverOffset', () => {
  it('is server minus device, and 0 with no server time', () => {
    expect(serverOffset(start + 90_000, start)).toBe(90_000)
    expect(serverOffset(start - 5_000, start)).toBe(-5_000)
    expect(serverOffset(null, start)).toBe(0)
    expect(serverOffset(undefined, start)).toBe(0)
    expect(serverOffset(Number.NaN, start)).toBe(0)
  })
})

describe('countdownState', () => {
  it('counts down to zero and never below', () => {
    expect(countdownState(start + 1500, start)).toEqual({ remainingMs: 1500, done: false })
    expect(countdownState(start, start)).toEqual({ remainingMs: 0, done: true })
    expect(countdownState(start, start + 10_000)).toEqual({ remainingMs: 0, done: true })
  })
})

describe('useNow', () => {
  it('ticks once per interval', () => {
    const { result } = renderHook(() => useNow(1000))
    expect(result.current).toBe(start)
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(result.current).toBe(start + 3000)
  })
})

describe('useServerNow', () => {
  it('follows the server clock, keeping the offset measured when the server time arrived', () => {
    const { result, rerender } = renderHook(({ server }: { server: number | null }) => useServerNow(server), {
      initialProps: { server: start + 90_000 },
    })
    expect(result.current).toBe(start + 90_000)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(result.current).toBe(start + 92_000)

    // A new response says the server is now only 10s ahead.
    rerender({ server: Date.now() + 10_000 })
    expect(result.current).toBe(start + 2000 + 10_000)
  })

  it('is the device clock with no server time', () => {
    const { result } = renderHook(() => useServerNow(null))
    expect(result.current).toBe(start)
  })
})

describe('useCountdown', () => {
  it('reports what is left and when it is done', () => {
    const { result, rerender } = renderHook(({ now }: { now: number }) => useCountdown(start + 5000, now), { initialProps: { now: start } })
    expect(result.current).toEqual({ remainingMs: 5000, done: false })
    rerender({ now: start + 5000 })
    expect(result.current.done).toBe(true)
  })
})

describe('useServerNow from a cached response', () => {
  it('measures the offset from when the response arrived, not from when it is shown', () => {
    // Fetched an hour ago, when the server was 30 seconds ahead of the phone; shown from the cache now.
    const fetchedAt = start - 3_600_000
    const { result } = renderHook(() => useServerNow(fetchedAt + 30_000, 1000, fetchedAt))
    expect(result.current).toBe(start + 30_000)
  })

  it('falls back to render time without one', () => {
    const { result } = renderHook(() => useServerNow(start + 30_000))
    expect(result.current).toBe(start + 30_000)
  })
})
