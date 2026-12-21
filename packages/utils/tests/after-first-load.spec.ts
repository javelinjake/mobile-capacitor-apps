import type { LoadHost } from '../src/async/after-first-load'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { afterFirstLoad } from '../src/async/after-first-load'

function fakeHost(readyState: string) {
  let onLoad: (() => void) | undefined
  const host: LoadHost = {
    document: { readyState },
    addEventListener: (_type, listener) => { onLoad = listener },
    removeEventListener: () => { onLoad = undefined },
    requestIdleCallback: (callback) => {
      callback()
      return 1
    },
    cancelIdleCallback: () => {},
  }
  return { host, load: () => onLoad?.() }
}

describe('afterFirstLoad', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('waits for the page to load, then for the delay, even when the browser is idle sooner', () => {
    const task = vi.fn()
    const { host, load } = fakeHost('loading')
    afterFirstLoad(task, 3000, host)
    vi.advanceTimersByTime(10_000)
    expect(task).not.toHaveBeenCalled()
    load()
    vi.advanceTimersByTime(2999)
    expect(task).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(task).toHaveBeenCalledOnce()
  })

  it('starts the delay at once on a page that has already loaded', () => {
    const task = vi.fn()
    afterFirstLoad(task, 3000, fakeHost('complete').host)
    vi.advanceTimersByTime(3000)
    expect(task).toHaveBeenCalledOnce()
  })

  it('does nothing once cancelled, before or after the load', () => {
    const task = vi.fn()
    const early = fakeHost('loading')
    afterFirstLoad(task, 3000, early.host)()
    early.load()
    const late = fakeHost('complete')
    afterFirstLoad(task, 3000, late.host)()
    vi.advanceTimersByTime(10_000)
    expect(task).not.toHaveBeenCalled()
  })

  it('runs without an idle callback (iOS)', () => {
    const task = vi.fn()
    afterFirstLoad(task, 100, {})
    vi.advanceTimersByTime(100)
    expect(task).toHaveBeenCalledOnce()
  })
})
