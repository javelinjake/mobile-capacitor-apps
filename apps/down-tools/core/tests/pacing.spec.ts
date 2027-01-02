import { describe, expect, it } from 'vitest'
import { BALANCE, coursesThrough, knowHowFor, priceNow, settle, SITES } from '../src'
import { digWith, HOUR, MINUTE, play, startAgain } from './helpers'

describe('pacing', () => {
  it('hires somebody in the first minute and has four of them in a quarter of an hour', () => {
    const minute = play(digWith(), MINUTE, 3)
    expect(minute.crew.mole).toBeGreaterThan(0)
    const quarter = play(minute, 14 * MINUTE, 3)
    expect(quarter.crew.vac).toBeGreaterThan(0)
    expect(quarter.daves).toBeGreaterThan(3)
  })

  it('always has something to buy before long in the first hole', () => {
    let state = digWith()
    for (let minute = 0; minute < 25; minute++) {
      const before = state
      state = play(state, MINUTE, 3)
      expect([state.gear, state.crew, state.kit.length], `minute ${minute}`).not.toEqual([before.gear, before.crew, before.kit.length])
    }
  })

  it('gets there without a single tap', () => {
    const state = play(digWith(), HOUR, 0)
    expect(state.crew.vac).toBeGreaterThan(0)
    expect(knowHowFor(state, BALANCE)).toBeGreaterThan(0)
  })

  it('goes far deeper in the second hole than the first, in less time', () => {
    const first = play(digWith(), 26 * MINUTE, 3)
    const second = play(startAgain(first), 16 * MINUTE, 3)
    expect(second.course).toBeGreaterThan(first.course * 1.15)
  })

  it('has a night away worth coming back to, and not worth more than playing', () => {
    const evening = play(digWith(), 20 * MINUTE, 3)
    const morning = settle(evening, BALANCE, 8 * HOUR, 'away')
    expect(morning.earned).toBeGreaterThan(evening.earned)
    expect(morning.state.course).toBeLessThan(play(evening, 2 * HOUR, 3).course)
  })

  it('never pays less for the same digging further down', () => {
    for (const [index, site] of SITES.entries()) {
      let last = 0
      for (let course = 0; course < coursesThrough(BALANCE, site); course++) {
        const price = priceNow({ ...digWith(), site: index, course }, BALANCE)
        expect(price, `${site.id}, course ${course}`).toBeGreaterThan(last)
        last = price
      }
    }
  })

  it('is a long way to the other side', () => {
    expect(coursesThrough(BALANCE, SITES[0]!)).toBe(699)
    expect(coursesThrough(BALANCE, SITES[1]!)).toBeLessThan(699)
  })
})
