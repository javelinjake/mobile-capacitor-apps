import type { Customer, Day } from '../src/day/types'
import { describe, expect, it } from 'vitest'
import * as rules from '../src'
import { play } from '../src/day/play'
import { seal } from '../src/day/sealed'
import { customer, day, jugOnTheStall } from './helpers'

/** Everything a screen can find out about a stall, as text. */
const everythingShown = (today: Day) => JSON.stringify(rules.lookAt(seal(today)))

const facing = (someone: Partial<Customer>) => day({ here: [customer(someone), null, null], board: jugOnTheStall() })

describe('what a screen can find out', () => {
  it('looks the same whatever somebody’s top price is', () => {
    const shown = [6, 8, 10, 14, 17.6].map(top => everythingShown(facing({ top })))

    expect(new Set(shown).size).toBe(1)
  })

  it('looks the same however patient they are', () => {
    const shown = [1, 3, 5].map(patience => everythingShown(facing({ patience })))

    expect(new Set(shown).size).toBe(1)
  })

  it('has no top or patience in it anywhere', () => {
    expect(everythingShown(facing({}))).not.toMatch(/top|patience/i)
    expect(JSON.stringify(rules.PEOPLE)).not.toMatch(/"top"|patience|startsAt/i)
  })

  it('runs the slider from their offer to 2.4 times the usual price', () => {
    const { slider } = rules.lookAt(seal(facing({ usual: 8, offer: 6, top: 7 }))).here[0]!

    expect(slider).toEqual({ least: 6, most: 19, start: 9.5, step: 0.5 })
  })

  it('isn’t told what they’d have gone to until it’s sold', () => {
    const { happened: turnedDown } = play(facing({ top: 10 }), { kind: 'ask', at: 0, place: 0, price: 12 })
    const { happened: walkedOff } = play(facing({ top: 7, patience: 1 }), { kind: 'ask', at: 0, place: 0, price: 19 })
    const { happened: sold } = play(facing({ top: 10 }), { kind: 'take', at: 0, place: 0 })

    expect(turnedDown).not.toHaveProperty('wouldHave')
    expect(walkedOff.kind).toBe('gone')
    expect(walkedOff).not.toHaveProperty('wouldHave')
    expect(sold).toHaveProperty('wouldHave', 10)
  })
})
