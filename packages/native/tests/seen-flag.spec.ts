// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSeenFlag } from '../src/seen-flag'

afterEach(() => vi.unstubAllGlobals())

describe('createSeenFlag', () => {
  it('is unseen at first, remembers being seen under its own key, and can be reset', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value), removeItem: (key: string) => store.delete(key) })
    const hint = createSeenFlag('test-hint')
    const other = createSeenFlag('test-other')
    const heard = vi.fn()
    const stop = hint.subscribe(heard)
    expect(hint.isSeen()).toBe(false)
    hint.markSeen()
    expect(hint.isSeen()).toBe(true)
    expect(store.get('test-hint')).toBe('seen')
    expect(other.isSeen()).toBe(false)
    expect(heard).toHaveBeenCalledTimes(1)
    // A second flag on the same key reads the same device: the app opened again.
    expect(createSeenFlag('test-hint').isSeen()).toBe(true)
    hint.reset()
    expect(hint.isSeen()).toBe(false)
    expect(store.has('test-hint')).toBe(false)
    stop()
    hint.markSeen()
    expect(heard).toHaveBeenCalledTimes(2)
  })

  it('still shows only once a visit when storage is not available', () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    const hint = createSeenFlag('test-hint')
    expect(hint.isSeen()).toBe(false)
    hint.markSeen()
    expect(hint.isSeen()).toBe(true)
  })
})
