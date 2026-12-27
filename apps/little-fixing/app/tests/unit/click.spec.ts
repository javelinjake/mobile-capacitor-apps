import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getGame, openGame, startAgain } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { bringTheHandle, playerOf } from './play'

/** The real game, with a phone that writes down what it would have played and buzzed. */
const phone = vi.hoisted(() => ({ played: [] as string[], buzzed: [] as string[] }))
vi.mock('@ld/game', async original => ({
  ...await original<typeof import('@ld/game')>(),
  createAudioManager: () => ({ preload: async () => {}, unlock: async () => {}, setSfxEnabled: () => {}, playSfx: async (name: string) => void phone.played.push(name) }),
}))
vi.mock('@/lib/feedback', () => ({ haptics: { buzz: (kind: string) => phone.buzzed.push(kind), tick: () => {} } }))

beforeEach(async () => {
  await openGame()
  await startAgain()
})
afterEach(() => {
  phone.played.length = 0
  phone.buzzed.length = 0
  updatePrefs(DEFAULTS)
  vi.unstubAllGlobals()
})

describe('fitting a part', () => {
  it('clicks and buzzes once, the moment it goes in', () => {
    // 1. Set up: the real game, at the gate with the handle, and quiet
    vi.stubGlobal('AudioContext', class {})
    const { session } = getGame()!
    bringTheHandle(playerOf(session))
    phone.played.length = 0

    // 2. Do one thing: fit it
    session.pressA()

    // 3. Check: one click and one buzz, straight away, with the coins
    expect([phone.played, phone.buzzed]).toEqual([['click', 'coin'], ['success']])
  })

  it('still buzzes with Sound switched off, and makes no sound', () => {
    // 1. Set up: the same, with Sound off on the Controls page
    vi.stubGlobal('AudioContext', class {})
    updatePrefs({ hasSound: false })
    const { session } = getGame()!
    bringTheHandle(playerOf(session))

    // 2. Do one thing: fit it
    session.pressA()

    // 3. Check: only the buzz
    expect([phone.played, phone.buzzed]).toEqual([[], ['success']])
  })
})
