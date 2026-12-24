import { afterEach, describe, expect, it, vi } from 'vitest'
import { session } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { bringTheHandle, playerOf } from './play'

/** The real game, with a phone that writes down what it would have played and buzzed. */
const phone = vi.hoisted(() => ({ played: [] as string[], buzzed: [] as string[] }))
vi.mock('@ld/game', async original => ({
  ...await original<typeof import('@ld/game')>(),
  createAudioManager: () => ({ preload: async () => {}, unlock: async () => {}, playSfx: async (name: string) => void phone.played.push(name) }),
}))
vi.mock('@/lib/feedback', () => ({ haptics: { buzz: (kind: string) => phone.buzzed.push(kind), tick: () => {} } }))

afterEach(() => {
  phone.played.length = 0
  phone.buzzed.length = 0
  session.startAgain()
  updatePrefs(DEFAULTS)
  vi.unstubAllGlobals()
})

describe('fitting a part', () => {
  it('clicks and buzzes once, the moment it goes in', () => {
    // 1. Set up: the real game, at the gate with the handle, and nothing heard on the way
    vi.stubGlobal('AudioContext', class {})
    bringTheHandle(playerOf(session))
    const onTheWay = [...phone.played, ...phone.buzzed]

    // 2. Do one thing: fit it
    session.pressA()

    // 3. Check: one click and one buzz, straight away
    expect(onTheWay).toEqual([])
    expect([phone.played, phone.buzzed]).toEqual([['click'], ['success']])
  })

  it('still buzzes with Sound switched off, and makes no sound', () => {
    // 1. Set up: the same, with Sound off on the Controls page
    vi.stubGlobal('AudioContext', class {})
    updatePrefs({ hasSound: false })
    bringTheHandle(playerOf(session))

    // 2. Do one thing: fit it
    session.pressA()

    // 3. Check: only the buzz
    expect([phone.played, phone.buzzed]).toEqual([[], ['success']])
  })
})
