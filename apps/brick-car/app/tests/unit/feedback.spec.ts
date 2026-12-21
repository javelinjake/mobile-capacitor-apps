import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { carryOverVibration, haptics, HAPTICS_KEY } from '@/lib/feedback'

// Node's own localStorage stands in for the browser's here, and it is not usable without a file: a plain map instead.
const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the Vibration switch', () => {
  it('a player who turned vibration off before the switch moved keeps it off', () => {
    carryOverVibration(false)
    expect(haptics.isOn()).toBe(false)
  })

  it('is on by default, and the old setting only counts until the new switch has been used', () => {
    carryOverVibration(true)
    expect(haptics.isOn()).toBe(true)
    haptics.setOn(true)
    carryOverVibration(false)
    expect(haptics.isOn()).toBe(true)
    expect(store.get(HAPTICS_KEY)).toBe('on')
  })
})
