// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCountUp } from '../src'

const frames: FrameRequestCallback[] = []
function frame(time: number) {
  const due = frames.splice(0)
  act(() => due.forEach(callback => callback(time)))
}

describe('useCountUp', () => {
  beforeEach(() => {
    frames.length = 0
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames.length = 0
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  const counting = (jump = false) => renderHook(({ value }) => useCountUp(value, { ms: 100, jump }), { initialProps: { value: 100 } })

  it('shows the first value at once, then counts up to a bigger one', () => {
    const { result, rerender } = counting()
    expect(result.current).toBe(100)
    rerender({ value: 200 })
    expect(result.current).toBe(100)
    frame(0)
    frame(50)
    expect(result.current).toBeGreaterThan(100)
    expect(result.current).toBeLessThan(200)
    frame(100)
    expect(result.current).toBe(200)
    expect(frames).toHaveLength(0)
  })

  it('drops to a smaller value at once', () => {
    const { result, rerender } = counting()
    rerender({ value: 40 })
    expect(result.current).toBe(40)
  })

  it('goes on from where it had got to when the value grows again', () => {
    const { result, rerender } = counting()
    rerender({ value: 200 })
    frame(0)
    frame(50)
    const midway = result.current
    rerender({ value: 300 })
    expect(result.current).toBe(midway)
    frame(200)
    frame(300)
    expect(result.current).toBe(300)
  })

  it('jumps when motion is reduced', () => {
    const { result, rerender } = counting(true)
    rerender({ value: 200 })
    expect(result.current).toBe(200)
  })
})
