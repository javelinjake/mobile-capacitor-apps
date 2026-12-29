// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usePrefersReducedMotion } from '../src/reduced-effects'

afterEach(() => vi.unstubAllGlobals())

// The phone's own setting, and nothing else: four cores says nothing about what the person wants.
it('goes by the phone setting alone, and keeps up when it is changed', () => {
  let matches = false
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', () => ({
    get matches() { return matches },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }))

  const { result, unmount } = renderHook(() => usePrefersReducedMotion())
  expect(result.current).toBe(false)

  matches = true
  act(() => listeners.forEach(listener => listener()))
  expect(result.current).toBe(true)

  unmount()
  expect(listeners.size).toBe(0)
})
