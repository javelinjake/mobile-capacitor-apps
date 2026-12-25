import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCalm } from '@/lib/use-calm'

const prefs = vi.hoisted(() => ({ isSteady: false }))
vi.mock('@/lib/prefs', () => ({ usePrefs: vi.fn(() => prefs) }))

/** A phone that does or does not ask for less motion, and can be told otherwise while the game is open. */
function phone(wantsLess: boolean) {
  const listeners = new Set<() => void>()
  const query = {
    matches: wantsLess,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => query)
  return {
    change(matches: boolean) {
      query.matches = matches
      listeners.forEach(listener => listener())
    },
  }
}

beforeEach(() => {
  prefs.isSteady = false
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('keeping things still', () => {
  it.each([
    { wantsLess: false, isSteady: false, isCalm: false },
    { wantsLess: true, isSteady: false, isCalm: true },
    { wantsLess: false, isSteady: true, isCalm: true },
  ])('is asked for by the phone or by "Steady lights": $wantsLess, $isSteady', ({ wantsLess, isSteady, isCalm }) => {
    // 1. Set up: the phone's own setting, and the game's
    phone(wantsLess)
    prefs.isSteady = isSteady

    // 2. Do one thing: ask
    const { result } = renderHook(() => useCalm())

    // 3. Check: either one is enough
    expect(result.current).toBe(isCalm)
  })

  it('is not decided by how many cores the phone says it has', () => {
    // 1. Set up: an iPhone, which never says more than four
    phone(false)
    vi.stubGlobal('navigator', { ...navigator, hardwareConcurrency: 4 })

    // 2. Do one thing: ask
    const { result } = renderHook(() => useCalm())

    // 3. Check: it still moves
    expect(result.current).toBe(false)
  })

  it('takes the phone\'s word as soon as it changes', () => {
    // 1. Set up: a phone that likes things moving
    const { change } = phone(false)
    const { result } = renderHook(() => useCalm())

    // 2. Do one thing: turn on less motion while the game is open
    act(() => change(true))

    // 3. Check: still, without opening it again
    expect(result.current).toBe(true)
  })
})
