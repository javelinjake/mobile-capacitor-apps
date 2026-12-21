import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, giveToTreasury, isGameRuleError, newClubState, treasuryLevel, withTreasury } from '../src'

const config = DEFAULT_CONFIG
const ctx = (coins: number) => ({ state: { ...newClubState(0, config), coins }, cards: [], catalogue: [], players: () => undefined, config, clubId: 'c', now: 0 })
function code(run: () => unknown) {
  try {
    run()
    return 'accepted'
  }
  catch (error) {
    return isGameRuleError(error) ? error.code : 'other'
  }
}

describe('the crew treasury', () => {
  it('reaches a level at each total, each with a bigger chest bonus', () => {
    expect(treasuryLevel(0, config)).toMatchObject({ level: 0, chestBonus: 0, next: { coins: 250_000 } })
    expect(treasuryLevel(250_000, config)).toMatchObject({ level: 1, chestBonus: 0.25 })
    expect(treasuryLevel(5_000_000, config)).toMatchObject({ level: 3, chestBonus: 1, next: null })
  })

  it('makes the coins in a chest bigger, and nothing else', () => {
    expect(withTreasury([{ kind: 'coins', amount: 2000 }, { kind: 'gems', amount: 20 }], 0.5)).toEqual([{ kind: 'coins', amount: 3000 }, { kind: 'gems', amount: 20 }])
  })

  it('takes whole coins the club has, at least the least gift', () => {
    const given = giveToTreasury(ctx(50_000), 10_000)
    expect(given.state.coins).toBe(40_000)
    expect(given.ledger).toEqual([{ currency: 'coins', amount: -10_000, reason: 'crew-treasury' }])
    expect(code(() => giveToTreasury(ctx(50_000), 10))).toBe('give-min')
    expect(code(() => giveToTreasury(ctx(500), 1000))).toBe('coins')
    expect(code(() => giveToTreasury(ctx(50_000), 1000.5))).toBe('give-min')
  })
})
