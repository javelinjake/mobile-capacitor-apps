import { afterEach, describe, expect, it, vi } from 'vitest'
import { leanFrom, requestTilt, watchTilt } from '../src/tilt'

afterEach(() => vi.unstubAllGlobals())

describe('tilt', () => {
  it('turns the left-right angle into a lean from -1 to 1, capped at the full lean', () => {
    expect(leanFrom({ beta: 0, gamma: 15 }, 30)).toBe(0.5)
    expect(leanFrom({ beta: 0, gamma: -60 }, 30)).toBe(-1)
    expect(leanFrom({ beta: null, gamma: null }, 30)).toBe(0)
  })

  it('uses the other axis when the screen is turned on its side', () => {
    expect(leanFrom({ beta: 15, gamma: 80 }, 30, 90)).toBe(0.5)
    expect(leanFrom({ beta: 15, gamma: 80 }, 30, 270)).toBe(-0.5)
    expect(leanFrom({ beta: 0, gamma: 15 }, 30, 180)).toBe(-0.5)
  })

  it('says unsupported with no tilt events, asks on an iPhone, and grants elsewhere without asking', async () => {
    vi.stubGlobal('window', {})
    expect(await requestTilt()).toBe('unsupported')
    expect(watchTilt(() => {})).toBeTypeOf('function')
    const requestPermission = vi.fn(async () => 'denied' as const)
    vi.stubGlobal('window', { DeviceOrientationEvent: Object.assign(() => {}, { requestPermission }) })
    expect(await requestTilt()).toBe('denied')
    expect(requestPermission).toHaveBeenCalled()
    vi.stubGlobal('window', { DeviceOrientationEvent: function DeviceOrientationEvent() {} })
    expect(await requestTilt()).toBe('granted')
  })

  it('skips a reading with no angles, and reads the older screen angle where the newer one is missing', () => {
    let send: (event: { beta: number | null, gamma: number | null }) => void = () => {}
    vi.stubGlobal('screen', {})
    vi.stubGlobal('window', {
      DeviceOrientationEvent: function DeviceOrientationEvent() {},
      orientation: 90,
      addEventListener: (_: string, listener: typeof send) => { send = listener },
      removeEventListener: () => {},
    })
    const leans: number[] = []
    watchTilt(lean => leans.push(lean))
    send({ beta: null, gamma: null })
    send({ beta: 15, gamma: 80 })
    expect(leans).toEqual([0.5])
  })
})
