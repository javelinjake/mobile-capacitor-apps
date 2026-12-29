import { describe, expect, it } from 'vitest'
import { ask } from '../src/day/ask'
import { play } from '../src/day/play'
import { customer, day, jugOnTheStall } from './helpers'

describe('asking a price', () => {
  it('sells for exactly their top price', () => {
    const keith = customer({ top: 10, offer: 6 })

    const { answer } = ask(keith, 10)

    expect(answer).toBe('sold')
  })

  it('forgives your first mistake, but not your second', () => {
    // 1. Set up: someone who'd pay up to £10 and has very little patience
    const vera = customer({ top: 10, offer: 6, patience: 1 })

    // 2. Do two things: ask too much, then ask too much again
    const first = ask(vera, 12)
    const second = ask(first.customer, 11)

    // 3. Check: she stays the first time and goes the second
    expect(first.answer).toBe('more')
    expect(second.answer).toBe('gone')
  })

  it('doesn’t forgive a first price of more than double what they’d pay', () => {
    const vera = customer({ top: 10, offer: 6, patience: 1 })

    const { answer } = ask(vera, 21)

    expect(answer).toBe('gone')
  })

  it('sells for what you asked, even if that’s less than they offered', () => {
    const generous = day({ here: [customer({ offer: 6 }), null, null], board: jugOnTheStall() })

    const { day: after } = play(generous, { kind: 'ask', at: 0, place: 0, price: 4 })

    expect(after.takings).toBe(4)
    expect(after.sold).toHaveLength(1)
  })

  it('never brings an offer up past their top', () => {
    for (let top = 0.5; top < 300; top += 0.7) {
      let someone = customer({ top, offer: top * 0.4, patience: 100 })
      for (let price = 0; price < 20; price++)
        someone = ask(someone, top * 1.2).customer
      expect(someone.offer).toBeLessThanOrEqual(top)
    }
  })

  it('makes them cross, and costs twice the patience, when it’s a silly price', () => {
    const pat = customer({ top: 10, patience: 4 })

    const silly = ask(pat, 14)
    const tooMuch = ask(pat, 12)

    expect(silly.answer).toBe('cross')
    expect(silly.customer.patience).toBe(2)
    expect(tooMuch.answer).toBe('more')
    expect(tooMuch.customer.patience).toBe(3)
  })
})
