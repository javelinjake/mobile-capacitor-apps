// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { countdownBeat, countdownStrength, createHapticsPreference } from '../src/haptics-setting'

vi.mock('../src/haptics', () => ({ impact: vi.fn(async () => {}), notification: vi.fn(async () => {}) }))

describe('countdown haptics', () => {
  it('builds from light to heavy over the last ten seconds', () => {
    expect([11, 10, 9, 7, 6, 4, 3, 1, 0].map(countdownStrength)).toEqual([null, 'light', 'light', 'light', 'medium', 'medium', 'heavy', 'heavy', null])
  })

  it('beats twice on the last second', () => {
    vi.useFakeTimers()
    const tick = vi.fn()
    countdownBeat({ tick }, 2)
    countdownBeat({ tick }, 1)
    vi.runAllTimers()
    expect(tick.mock.calls.map(call => call[0])).toEqual(['heavy', 'heavy', 'heavy'])
    vi.useRealTimers()
  })
})

describe('createHapticsPreference', () => {
  it('is on by default, remembers off, and ticks on button taps only while on', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) })
    const { impact } = await import('../src/haptics')
    const haptics = createHapticsPreference('test-haptics')
    expect(haptics.isOn()).toBe(true)
    const stop = haptics.installTapHaptics()
    const button = document.createElement('button')
    document.body.append(button)
    button.click()
    expect(impact).toHaveBeenCalledTimes(1)
    haptics.setOn(false)
    expect(store.get('test-haptics')).toBe('off')
    button.click()
    expect(impact).toHaveBeenCalledTimes(1)
    stop()
    vi.unstubAllGlobals()
  })

  it('ticks on the app\'s own tappable selector and skips what it says to skip', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) })
    const { impact } = await import('../src/haptics')
    vi.mocked(impact).mockClear()
    const haptics = createHapticsPreference('pp-test', { tappable: 'button, [data-tap]', skip: '[data-sound="none"]' })
    const stop = haptics.installTapHaptics()
    const tile = document.createElement('div')
    tile.setAttribute('data-tap', '')
    const silent = document.createElement('button')
    silent.setAttribute('data-sound', 'none')
    const link = document.createElement('a')
    link.href = '#'
    document.body.append(tile, silent, link)
    tile.click()
    silent.click()
    link.click()
    expect(impact).toHaveBeenCalledTimes(1)
    stop()
    vi.unstubAllGlobals()
  })
})
