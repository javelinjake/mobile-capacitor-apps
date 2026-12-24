// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMediaQuery } from '../src/media-query'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** A screen that can be turned on its side. */
function stubScreen() {
  const listeners = new Set<() => void>()
  let isWide = false
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return isWide
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }))
  return {
    listeners,
    turn() {
      isWide = !isWide
      listeners.forEach(listener => listener())
    },
  }
}

describe('useMediaQuery', () => {
  it('follows the screen as it is turned, and stops listening afterwards', () => {
    const screen = stubScreen()
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 900px)'))
    expect(result.current).toBe(false)
    act(() => screen.turn())
    expect(result.current).toBe(true)
    unmount()
    expect(screen.listeners.size).toBe(0)
  })

  it('is false where the browser cannot say', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(renderHook(() => useMediaQuery('(min-width: 900px)')).result.current).toBe(false)
  })
})
