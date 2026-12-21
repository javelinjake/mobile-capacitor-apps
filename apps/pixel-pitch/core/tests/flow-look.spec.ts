import { describe, expect, it } from 'vitest'
import { buyLook, DEFAULT_CONFIG, isGameRuleError, newClubState, wearLook } from '../src'

const config = DEFAULT_CONFIG
const ctx = (state = newClubState(0, config)) => ({ state, cards: [], catalogue: [], players: () => undefined, config, clubId: 'c', now: 0 })
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('looks bought with coins', () => {
  it('are bought once for their coins, and worn at once', () => {
    const rich = { ...newClubState(0, config), coins: 100_000 }
    const bought = buyLook(ctx(rich), 'frame-silver')
    expect(bought.state.coins).toBe(50_000)
    expect(bought.state.look).toEqual({ owned: ['frame-silver'], pitch: null, banner: null, frame: 'frame-silver' })
    expect(code(() => buyLook(ctx(bought.state), 'frame-silver'))).toBe('owned')
    expect(code(() => buyLook(ctx({ ...rich, coins: 10 }), 'frame-silver'))).toBe('coins')
    expect(code(() => buyLook(ctx(rich), 'hat'))).toBe('look')
  })

  it('are worn or taken off, only if owned and of that kind', () => {
    const owned = buyLook(ctx({ ...newClubState(0, config), coins: 100_000 }), 'pitch-checks').state
    expect(wearLook(ctx(owned), 'pitch', null).state.look.pitch).toBeNull()
    expect(code(() => wearLook(ctx(owned), 'pitch', 'pitch-wide'))).toBe('not-owned')
    expect(code(() => wearLook(ctx(owned), 'frame', 'pitch-checks'))).toBe('look')
  })
})
