import type { Touch } from '../src'
import { describe, expect, it } from 'vitest'
import { bestPossible, isAway, JOBS, look, newStop, play, playAll as playEach, settle, timeOf } from '../src'
import { DESIGNED, designedTouches, hold, letGo, playAll, QUICKEST, swipe, swipeBoth } from './test-helpers'

describe('letting go of the jack', () => {
  it('loses the wheel if the nut isn’t tight yet', () => {
    const stop = playAll([
      hold('jack', 0),
      hold('gun', 0.2),
      letGo('gun', 0.6),
      swipeBoth(0.7, 1.3),
      hold('gun', 1.3),
      letGo('jack', 1.7), // the nut needs until 1.75 at best
    ])

    expect(stop.lost).toMatchObject({ during: 'nutOn', early: 50, clicksLeft: 1 })
    expect(timeOf(stop)).toBeUndefined()
  })

  it('says what the time would have been, let go on the green', () => {
    const { lost } = playAll([hold('jack', 0), hold('gun', 0.2), letGo('gun', 0.6), swipeBoth(0.7, 1.3), hold('gun', 1.3), letGo('jack', 1.7)])

    expect(lost?.would).toBe(1850)
  })

  it('keeps the wheel from the moment it goes green, and not a thousandth before', () => {
    const upTo = [hold('jack', 0), hold('gun', 0.2), letGo('gun', 0.6), swipeBoth(0.7, 1.3), hold('gun', 1.3)]

    expect(playAll([upTo, letGo('jack', 1.749), letGo('gun', 1.749)].flat()).lost).toBeDefined()
    expect(timeOf(playAll([upTo, letGo('jack', 1.75), letGo('gun', 1.75)].flat()))).toBe(1850)
  })

  it('loses the wheel with no wheel on at all', () => {
    expect(playAll([hold('jack', 0), hold('gun', 0.12), letGo('gun', 0.45), swipe(0.5), letGo('jack', 0.6)]).lost?.during).toBe('swap')
  })

  it('only lets the car down again while the old nut is still done up', () => {
    const stop = playAll([hold('jack', 0), letGo('jack', 0.2), hold('jack', 0.5), hold('gun', 0.5), letGo('gun', 1)])

    expect(stop.lost).toBeUndefined()
    expect(stop.splits).toEqual({ jackUp: 120, nutOff: 800 })
  })

  it('never saves time by lifting early: the car has to be right up first', () => {
    const stop = playAll([hold('jack', 0), letGo('jack', 0.1), hold('jack', 0.2)])

    expect(stop.splits.jackUp).toBe(320)
  })
})

describe('the clock', () => {
  it('adds up: the five parts are the total, to the thousandth', () => {
    const stop = playAll(designedTouches, DESIGNED)

    expect(stop.splits).toEqual({ jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 })
    expect(timeOf(stop)).toBe(2187)
  })

  it('adds up when the touches come between two thousandths', () => {
    const stop = playAll(designedTouches.map(touch => ({ ...touch, at: touch.at + 0.4999 })), DESIGNED)

    expect(JOBS.reduce((sum, job) => sum + stop.splits[job]!, 0)).toBe(timeOf(stop))
    expect(Number.isInteger(timeOf(stop))).toBe(true)
  })

  it.each([30, 60, 120, 7])('is the same on a screen that draws %i times a second', (rate) => {
    let stop = newStop(DESIGNED)
    const left = [...designedTouches]
    for (let now = -500; now < 3000; now += 1000 / rate) {
      // A picture is drawn, and only then do the touches that happened before it turn up.
      look(stop, now)
      while (left.length > 0 && left[0]!.at <= now)
        stop = play(stop, left.shift()!)
    }

    expect(timeOf(settle(stop, 3000))).toBe(2187)
  })

  it('cannot be beaten: 1.27 with no time to think at all', () => {
    const everythingAtOnce = playAll([
      hold('jack', 0),
      hold('gun', 0),
      swipe(0),
      letGo('gun', 0.42),
      swipe(0.42),
      swipe(0.42),
      hold('gun', 0.42),
      letGo('gun', 1.17),
      letGo('jack', 1.17),
    ])

    expect(bestPossible(QUICKEST)).toBe(1270)
    expect(timeOf(everythingAtOnce)).toBe(1270)
  })

  it('cannot be beaten by any mess of touches', () => {
    const times = Array.from({ length: 3000 }, (_, seed) => timeOf(playAll(mess(seed)))).filter(time => time !== undefined)

    expect(times.length).toBeGreaterThan(5)
    expect(Math.min(...times)).toBeGreaterThanOrEqual(1270)
  })
})

describe('fingers', () => {
  it('both count when two pads are pressed in the same moment, either way round', () => {
    const jackFirst = playAll([hold('jack', 0.1), hold('gun', 0.1)])
    const gunFirst = playAll([hold('gun', 0.1), hold('jack', 0.1)])

    expect(jackFirst.splits).toEqual({ jackUp: 220, nutOff: 300 })
    expect(gunFirst.splits).toEqual(jackFirst.splits)
  })

  it('waits for the gun to be off before the tyre moves, without losing the swipe', () => {
    const stop = playAll([hold('jack', 0), hold('gun', 0), swipe(0.5), swipe(0.6), letGo('gun', 0.7)])

    expect(stop.splits.swap).toBe(700 + 300 - 420)
  })

  it('takes no notice of a pad pressed twice or let go twice', () => {
    const [first, ...rest] = designedTouches
    const stop = playAll([first!, first!, letGo('gun', 0.1), ...rest, letGo('jack', 2.1)], DESIGNED)

    expect(timeOf(stop)).toBe(2187)
  })

  it('puts touches that arrive out of order at the last moment it knows', () => {
    const stop = playEach(newStop(QUICKEST), [hold('jack', 0.5), hold('gun', 0.4)])

    expect(stop.gunSince).toBe(500)
  })
})

describe('mistakes', () => {
  it('leaves the nut pink when the gun comes off too soon, and carries on from there', () => {
    const upTo = [hold('jack', 0), hold('gun', 0), letGo('gun', 0.42), swipeBoth(0.42, 0.72), hold('gun', 0.72), letGo('gun', 0.92)]
    const short = playAll(upTo)

    expect(short.job).toBe('nutOn')
    expect(look(short, 1000).nut).toMatchObject({ state: 'loose' })
    expect(playAll([...upTo.flat(), hold('gun', 1.5)]).splits.nutOn).toBe(1500 + 250 - 720)
  })

  it('does not move the tyre before the nut is loose', () => {
    const stop = playAll([hold('jack', 0), hold('gun', 0.1), swipe(0.3), letGo('gun', 0.5)])

    expect(stop.job).toBe('swap')
    expect(stop.swipes).toEqual([])
    expect(stop.refusedAt).toBe(300)
  })

  it('costs half a second to press before the car stops', () => {
    expect(playAll([hold('jack', -0.2)]).splits.jackUp).toBe(620)
    expect(playAll([hold('gun', -0.2), letGo('gun', -0.1), hold('jack', 0.1)]).splits.jackUp).toBe(620)
    expect(playAll([hold('jack', 0)]).splits.jackUp).toBe(120)
  })

  it('holds the car up while the gun is still on past green, and costs only that', () => {
    const stop = playAll(designedTouches.map(touch => touch.pad === 'gun' && touch.at === 2000 ? { ...touch, at: 2300 } : touch).toSorted((one, two) => one.at - two.at), DESIGNED)

    expect(stop.lost).toBeUndefined()
    expect(timeOf(stop)).toBe(2400)
  })
})

describe('the slow practice', () => {
  const slow = { isForgiving: true }

  it('waits when the jack is let go, and never loses a wheel', () => {
    const stop = settle(playEach(newStop(QUICKEST, slow), [
      hold('jack', 0),
      hold('gun', 0.2),
      letGo('jack', 0.3), // 100 done, 200 to go
      hold('jack', 5),
    ]), 60_000)

    expect(stop.lost).toBeUndefined()
    expect(stop.splits.nutOff).toBe(5000 + 120 + 200 - 120)
  })
})

describe('practising the drop', () => {
  it('starts with the new tyre on, and a loose nut can still lose it', () => {
    const start = newStop(QUICKEST, { jobs: ['jackUp', 'nutOn', 'jackDown'] })
    const good = settle(playEach(start, [hold('jack', 0), hold('gun', 0), letGo('jack', 0.6), letGo('gun', 0.6)]), 9999)
    const bad = playEach(start, [hold('jack', 0), hold('gun', 0), letGo('jack', 0.5)])

    expect(look(start, 0).tyre).toEqual({ kind: 'new', away: 0 })
    expect(good.splits).toEqual({ jackUp: 120, nutOn: 450, jackDown: 130 })
    expect(bad.lost?.early).toBe(70)
  })
})

it('has nothing left to do once the car is away', () => {
  const stop = playAll(designedTouches, DESIGNED)

  expect(isAway(stop)).toBe(true)
  expect(play(stop, hold('jack', 5))).toBe(stop)
})

/** Fast, clumsy fingers, the same for the same number. */
function mess(seed: number): Touch[] {
  let state = seed * 7919 + 13
  const next = (below: number) => {
    state = (state * 48271) % 2147483647
    return state % below
  }
  const touches: Touch[] = [hold('jack', next(60) / 1000)]
  let at = 0
  for (let index = 0; index < 60; index++) {
    at += next(90) / 1000
    const roll = next(12)
    touches.push(roll < 5 ? swipe(at) : roll < 9 ? hold('gun', at) : roll < 11 ? letGo('gun', at) : letGo('jack', at + 0.6))
  }
  return touches.toSorted((one, two) => one.at - two.at)
}
