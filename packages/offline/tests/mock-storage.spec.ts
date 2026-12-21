import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockPersistence } from '../src/mock-storage'

function fakeStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: key => values.get(key) ?? null,
    key: index => [...values.keys()][index] ?? null,
    removeItem: key => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  }
}

describe('mockPersistence', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps a playtest save in localStorage, so it survives the app closing', () => {
    const local = fakeStorage()
    vi.stubGlobal('localStorage', local)
    vi.stubGlobal('sessionStorage', fakeStorage())
    const { mockStorage, isPlaytestBuild } = mockPersistence({ dataMode: 'mock', persist: '1' })
    expect(isPlaytestBuild).toBe(true)
    mockStorage().setItem('save', 'kept')
    expect(local.getItem('save')).toBe('kept')
  })

  it('starts every test and Lighthouse run empty, in sessionStorage', () => {
    const session = fakeStorage()
    vi.stubGlobal('localStorage', fakeStorage())
    vi.stubGlobal('sessionStorage', session)
    const { mockStorage, isPlaytestBuild } = mockPersistence({ dataMode: 'mock' })
    expect(isPlaytestBuild).toBe(false)
    expect(mockStorage()).toBe(session)
  })

  it('is never a playtest build against a real api', () => {
    expect(mockPersistence({ dataMode: 'live', persist: '1' }).isPlaytestBuild).toBe(false)
    expect(mockPersistence({}).isPlaytestBuild).toBe(false)
  })
})
