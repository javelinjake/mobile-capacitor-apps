import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLatePiece } from '../src/late-piece'
import { renderHook } from './hook-harness'

vi.mock('react', async (importOriginal) => {
  const harness = await import('./hook-harness')
  return { ...await importOriginal<typeof import('react')>(), useState: harness.useState, useEffect: harness.useEffect }
})

/** A page that writes down each time it is opened again. */
const reload = vi.fn()
/** Lets everything that has already been answered be heard. */
const settle = () => vi.advanceTimersByTimeAsync(0)
const missing = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))

beforeEach(() => {
  vi.useFakeTimers()
  reload.mockClear()
  vi.stubGlobal('window', { location: { href: 'https://example.test/', reload } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useLatePiece', () => {
  it('hands over the piece, even one that is a function', async () => {
    const Game = () => 'the game'
    const load = vi.fn(async () => Game)
    const hook = renderHook(() => useLatePiece(load))
    expect(hook.current()).toMatchObject({ state: 'coming', piece: null })

    await settle()
    expect(hook.current()).toMatchObject({ state: 'here', piece: Game })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('says it is slow only after a while, and never once it is here', async () => {
    let arrive = (_: string) => {}
    const load = () => new Promise<string>(resolve => void (arrive = resolve))
    const hook = renderHook(() => useLatePiece(load, { slowAfterMs: 2000 }))

    await vi.advanceTimersByTimeAsync(1999)
    expect(hook.current().state).toBe('coming')
    await vi.advanceTimersByTimeAsync(1)
    expect(hook.current().state).toBe('slow')

    arrive('piece')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(hook.current().state).toBe('here')
  })

  it('says when it will not come, and stays saying so', async () => {
    const hook = renderHook(() => useLatePiece(missing))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(hook.current()).toMatchObject({ state: 'missing', piece: null, misses: 0 })
  })

  it('opens the page again when it can be reached, since a new release has given the file another name', async () => {
    const ask = vi.fn(async () => ({ ok: true }))
    vi.stubGlobal('fetch', ask)
    const hook = renderHook(() => useLatePiece(missing))
    await settle()

    hook.current().tryAgain()
    expect(hook.current().state).toBe('trying')
    await settle()
    expect(ask).toHaveBeenCalledWith('https://example.test/', expect.objectContaining({ cache: 'no-store' }))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['there is no signal', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the server is having a bad day', async () => ({ ok: false })],
  ])('keeps the page there is when %s, and counts the miss', async (_, answer) => {
    vi.stubGlobal('fetch', vi.fn(answer))
    const hook = renderHook(() => useLatePiece(missing))
    await settle()

    for (const misses of [1, 2]) {
      hook.current().tryAgain()
      await settle()
      expect(hook.current()).toMatchObject({ state: 'missing', misses })
    }
    expect(reload).not.toHaveBeenCalled()
  })

  it('asks once however often the button is pressed while it is looking', async () => {
    const ask = vi.fn(() => new Promise(() => {}))
    vi.stubGlobal('fetch', ask)
    const hook = renderHook(() => useLatePiece(missing))
    await settle()

    hook.current().tryAgain()
    hook.current().tryAgain()
    hook.current().tryAgain()
    expect(ask).toHaveBeenCalledTimes(1)
  })

  it('stops looking after ten seconds with no answer, so the button works again', async () => {
    vi.stubGlobal('fetch', vi.fn((_: string, { signal }: RequestInit) => new Promise((_, reject) => signal!.addEventListener('abort', () => reject(signal!.reason)))))
    const hook = renderHook(() => useLatePiece(missing))
    await settle()

    hook.current().tryAgain()
    await vi.advanceTimersByTimeAsync(9_999)
    expect(hook.current().state).toBe('trying')
    await vi.advanceTimersByTimeAsync(1)
    expect(hook.current()).toMatchObject({ state: 'missing', misses: 1 })
    expect(reload).not.toHaveBeenCalled()
  })

  it('says nothing to a screen that has gone', async () => {
    const hook = renderHook(() => useLatePiece(async () => 'piece'))
    hook.unmount()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(vi.getTimerCount()).toBe(0)
  })
})
