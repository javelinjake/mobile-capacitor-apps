// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useSecondTick } from '../src/second-tick'

describe('useSecondTick', () => {
  it('fires once per whole second from ten down to one, however often it renders', () => {
    const onSecond = vi.fn()
    const { rerender } = renderHook(({ ms }) => useSecondTick(ms, onSecond), { initialProps: { ms: 12_000 as number | null } })
    for (const ms of [11_000, 10_400, 10_000, 9_990, 9_750, 9_001, 8_999, 2_000, 1_500, 600, 0])
      rerender({ ms })
    expect(onSecond.mock.calls.map(call => call[0])).toEqual([10, 9, 2, 1])
  })

  it('starts again after the clock goes away', () => {
    const onSecond = vi.fn()
    const { rerender } = renderHook(({ ms }) => useSecondTick(ms, onSecond, 3), { initialProps: { ms: 2_500 as number | null } })
    rerender({ ms: null })
    rerender({ ms: 2_500 })
    expect(onSecond.mock.calls.map(call => call[0])).toEqual([3, 3])
  })
})
