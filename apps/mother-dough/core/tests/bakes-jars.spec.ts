import { describe, expect, it } from 'vitest'
import { bakeById, BAKES, bakesMade, canBake, DAY, HOUR, kitchenOf, LOOKS, looksOwned, NO_BAKES, SOLD_LOOKS, takeHalf, timesOf } from '../src'
import { gerald } from './helpers'

const doubled = (him = gerald()) => timesOf(him, kitchenOf(him)).doublesAt

describe('bakes', () => {
  it('needs him doubled for any of them, and uses half', () => {
    const him = gerald({ water: 6, wetDays: 3, born: 0 })
    for (const { id } of BAKES) {
      expect(canBake(id, him, doubled(him) - 1)).toBe(false)
      expect(canBake(id, him, doubled(him))).toBe(true)
      expect(canBake(id, takeHalf(him, doubled(him)), doubled(him))).toBe(false)
    }
  })

  it('makes pancakes from anything, and a loaf only from his best two hours', () => {
    const him = gerald()
    expect(canBake('pancakes', him, doubled() + 3.9 * HOUR)).toBe(true)
    expect(canBake('loaf', him, doubled() + 2 * HOUR)).toBe(true)
    expect(canBake('loaf', him, doubled() + 2 * HOUR + 1)).toBe(false)
    expect(bakeById('loaf').problem(him, doubled() + 3 * HOUR)).toBe('He’s past his best for bread today')
  })

  it('gives a loaf twice as long when he is slowed down', () => {
    const him = gerald({ slow: true })
    expect(canBake('loaf', him, doubled(him) + 4 * HOUR)).toBe(true)
  })

  it('wants extra water for pizza, and two days of it for focaccia', () => {
    expect(canBake('pizza', gerald(), doubled())).toBe(false)
    const wet = gerald({ water: 5, wetDays: 1 })
    expect(canBake('pizza', wet, doubled(wet))).toBe(true)
    expect(bakeById('focaccia').problem(wet, doubled(wet))).toBe('One more wet day and he’s ready')
    expect(canBake('focaccia', { ...wet, wetDays: 2 }, doubled(wet))).toBe(true)
  })

  it('makes crumpets once he is over 30 days old, and says how old he is before that', () => {
    const now = doubled()
    expect(canBake('crumpets', gerald({ born: now - 30 * DAY }), now)).toBe(false)
    expect(canBake('crumpets', gerald({ born: now - 30 * DAY - 1 }), now)).toBe(true)
    expect(bakeById('crumpets').problem(gerald({ born: now - DAY }), now)).toBe('He’s only 1 day old')
  })

  it('adds them up', () => {
    expect(bakesMade({ ...NO_BAKES, loaf: 9, pizza: 3 })).toBe(12)
  })
})

describe('jars', () => {
  it('has fourteen, three of them free and eleven in the set', () => {
    expect(LOOKS).toHaveLength(14)
    expect(looksOwned(false)).toHaveLength(3)
    expect(SOLD_LOOKS).toHaveLength(11)
    expect(looksOwned(true)).toHaveLength(14)
    expect(new Set(LOOKS.map(({ id }) => id)).size).toBe(14)
  })
})
