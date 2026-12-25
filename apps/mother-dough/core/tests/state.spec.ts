import { describe, expect, it } from 'vitest'
import { DAY, feed, FEED, feedProblem, feedsToForgive, HOUR, hoursToDouble, LEVELS, LONGEST_IN_THE_FRIDGE, MINUTE, progressNow, putInFridge, setSlow, stateAt, stateNow, takeHalf, takeOutOfFridge, timesOf, warmthOn } from '../src'
import { at, gerald, jar, monday, MONDAY } from './helpers'

const USUAL = { flour: FEED.flour, water: FEED.water }
const WEDNESDAY = '2026-09-09'

describe('how he is', () => {
  it('is neglected on Wednesday morning if he was last fed on Monday morning', () => {
    expect(stateAt(gerald(), at('2026-09-09T08:00'), 1).mood).toBe('neglected')
  })

  it('is rising again by Wednesday night after two feeds', () => {
    const once = feed(gerald(), USUAL, at('2026-09-09T08:00'), WEDNESDAY)
    const twice = feed(once, USUAL, at('2026-09-09T20:00'), WEDNESDAY)
    expect(stateAt(twice, at('2026-09-09T22:00'), 1).mood).toBe('rising')
  })

  it('goes through every state in order, and stops at neglected', () => {
    const moods: string[] = []
    for (let time = 0; time <= 60 * DAY; time += 10 * MINUTE) {
      const { mood } = stateAt(jar(), monday + time, 1)
      if (moods.at(-1) !== mood)
        moods.push(mood)
    }
    expect(moods).toEqual(['justFed', 'rising', 'doubled', 'settled', 'hungry', 'neglected'])
  })

  it('has him sleepy for an hour, doubled for four, hungry at a day and sulking at a day and a half', () => {
    const { doublesAt, sinksAt } = timesOf(jar(), 1)
    expect(stateAt(jar(), monday + HOUR - 1, 1).mood).toBe('justFed')
    expect(stateAt(jar(), monday + HOUR, 1).mood).toBe('rising')
    expect(stateAt(jar(), doublesAt - 1, 1).mood).toBe('rising')
    expect(stateAt(jar(), doublesAt, 1).mood).toBe('doubled')
    expect(sinksAt - doublesAt).toBe(4 * HOUR)
    expect(stateAt(jar(), sinksAt - 1, 1).mood).toBe('doubled')
    expect(stateAt(jar(), sinksAt, 1).mood).toBe('settled')
    expect(stateAt(jar(), monday + 24 * HOUR, 1).mood).toBe('hungry')
    expect(stateAt(jar(), monday + 36 * HOUR, 1).mood).toBe('neglected')
  })

  it('takes between five and nine hours to double, whatever he is fed and however warm it is', () => {
    const all = [0, 3, 7].flatMap(flour => [0, 4, 7].flatMap(water => [0.9, 1, 1.1].map(warmth => hoursToDouble({ flour, water }, warmth))))
    expect(Math.min(...all)).toBeCloseTo(5, 5)
    expect(Math.max(...all)).toBeCloseTo(9, 5)
  })

  it('is slower with more flour, and quicker with more water or a warmer kitchen', () => {
    expect(hoursToDouble({ flour: 5, water: 4 }, 1)).toBeGreaterThan(hoursToDouble({ flour: 3, water: 4 }, 1))
    expect(hoursToDouble({ flour: 3, water: 6 }, 1)).toBeLessThan(hoursToDouble({ flour: 3, water: 4 }, 1))
    expect(hoursToDouble(USUAL, 1.1)).toBeLessThan(hoursToDouble(USUAL, 0.9))
  })

  it('climbs to the red line without ever slipping, and is over it once doubled', () => {
    const { doublesAt } = timesOf(jar(), 1)
    let before = 0
    for (let time = monday; time < doublesAt; time += 5 * MINUTE) {
      const { level } = stateAt(jar(), time, 1)
      expect(level).toBeGreaterThanOrEqual(before)
      expect(level).toBeLessThanOrEqual(LEVELS.line)
      before = level
    }
    expect(stateAt(jar(), doublesAt, 1).level).toBeGreaterThan(LEVELS.line)
  })

  it('reads the same from the dates alone, so the kitchen never changes under him at midnight', () => {
    const late = at('2026-09-07T22:00')
    const fed = jar({ fedAt: late })
    const { doublesAt } = timesOf(fed, warmthOn(MONDAY))
    expect(stateNow(fed, doublesAt - 1).mood).toBe('rising')
    expect(stateNow(fed, doublesAt).mood).toBe('doubled')
    expect(progressNow(fed, doublesAt)).toBe(1)
  })
})

describe('feeding him', () => {
  it('can’t be done in the first hour, or in the fridge', () => {
    expect(feedProblem(jar(), monday + 59 * MINUTE)).toBe('tooSoon')
    expect(feedProblem(jar(), monday + HOUR)).toBeNull()
    expect(feedProblem(putInFridge(jar(), monday + 2 * HOUR), monday + DAY)).toBe('inTheFridge')
    expect(feed(jar(), USUAL, monday + MINUTE, MONDAY)).toEqual(jar())
  })

  it('isn’t done twice because a screen’s clock is a moment behind', () => {
    expect(feedProblem(jar(), monday - 999)).toBe('tooSoon')
    expect(feedProblem(jar(), monday - HOUR)).toBeNull()
  })

  it('starts him again, whatever he was doing', () => {
    const fed = feed(jar({ halfTaken: true }), { flour: 6, water: 1 }, monday + 9 * HOUR, MONDAY)
    expect(fed).toMatchObject({ flour: 6, water: 1, fedAt: monday + 9 * HOUR, halfTaken: false })
    expect(stateNow(fed, monday + 9 * HOUR).mood).toBe('justFed')
  })

  it('takes two feeds to be forgiven, and the first leaves him sulking', () => {
    const late = monday + 2 * DAY
    expect(feedsToForgive(jar(), late)).toBe(2)
    const once = feed(jar(), USUAL, late, WEDNESDAY)
    expect(feedsToForgive(once, late)).toBe(1)
    expect(stateNow(once, late + 8 * HOUR).mood).toBe('neglected')
    const twice = feed(once, USUAL, late + 8 * HOUR, WEDNESDAY)
    expect(feedsToForgive(twice, late + 8 * HOUR)).toBe(0)
    expect(stateNow(twice, late + 8 * HOUR).mood).toBe('justFed')
  })

  it('starts the sulk again if he is left again half way through it', () => {
    const once = feed(jar(), USUAL, monday + 2 * DAY, WEDNESDAY)
    expect(feedsToForgive(once, monday + 4 * DAY)).toBe(2)
  })

  it('counts wet days running, one a day', () => {
    const wet = { flour: 3, water: 5 }
    let him = feed(jar(), wet, monday + 2 * HOUR, MONDAY)
    expect(him.wetDays).toBe(1)
    him = feed(him, wet, monday + 5 * HOUR, MONDAY)
    expect(him.wetDays).toBe(1)
    him = feed(him, wet, monday + DAY, '2026-09-08')
    expect(him.wetDays).toBe(2)
    expect(feed(him, USUAL, monday + 2 * DAY, WEDNESDAY).wetDays).toBe(0)
    expect(feed(him, wet, monday + 3 * DAY, '2026-09-10').wetDays).toBe(1)
    expect(feed({ ...him, slow: true, fedAt: monday + DAY }, wet, monday + 3 * DAY, '2026-09-10').wetDays).toBe(3)
  })

  it('keeps the sliders to their eight steps', () => {
    expect(feed(jar(), { flour: 99, water: -4 }, monday + DAY, '2026-09-08')).toMatchObject({ flour: 7, water: 0 })
  })
})

describe('using half', () => {
  it('is only while he is doubled, and once each time', () => {
    const { doublesAt } = timesOf(jar(), warmthOn(MONDAY))
    expect(takeHalf(jar(), doublesAt - 1).halfTaken).toBe(false)
    const used = takeHalf(jar(), doublesAt)
    expect(used.halfTaken).toBe(true)
    expect(stateNow(used, doublesAt).mood).toBe('settled')
    expect(takeHalf(used, doublesAt + 1)).toBe(used)
  })
})

describe('the clock', () => {
  it('stands still in the fridge, for every timer he has', () => {
    for (const hours of [0.5, 3, 9, 20, 30]) {
      const before = stateNow(jar(), monday + hours * HOUR)
      const cold = putInFridge(jar(), monday + hours * HOUR)
      expect(stateNow(cold, monday + 40 * DAY)).toEqual(before)
      const out = takeOutOfFridge(cold, monday + 40 * DAY)
      expect(out.fridgeSince).toBeUndefined()
      expect(stateNow(out, monday + 40 * DAY)).toEqual(before)
    }
  })

  it('starts again after eight weeks in the fridge', () => {
    const cold = putInFridge(jar(), monday + HOUR)
    expect(stateNow(cold, monday + HOUR + LONGEST_IN_THE_FRIDGE).mood).toBe('rising')
    expect(stateNow(cold, monday + HOUR + LONGEST_IN_THE_FRIDGE + 2 * DAY).mood).toBe('neglected')
    const out = takeOutOfFridge(cold, monday + HOUR + LONGEST_IN_THE_FRIDGE + 2 * DAY)
    expect(stateNow(out, monday + HOUR + LONGEST_IN_THE_FRIDGE + 2 * DAY).mood).toBe('neglected')
  })

  it('never makes him sulk by going back, and lets him be fed', () => {
    for (const back of [HOUR, DAY, 400 * DAY]) {
      expect(stateNow(jar(), monday - back).mood).toBe('justFed')
      expect(feedProblem(jar(), monday - back)).toBeNull()
      expect(feed(jar(), USUAL, monday - back, '2026-08-01').fedAt).toBe(monday - back)
      expect(stateNow(putInFridge(jar(), monday - back), monday - back).mood).toBe('justFed')
    }
  })

  it('goes at half the speed when he is slowed down, without moving him', () => {
    for (const hours of [0.5, 4, 10, 25]) {
      const now = monday + hours * HOUR
      const slow = setSlow(jar(), true, now)
      expect(stateNow(slow, now).mood).toBe(stateNow(jar(), now).mood)
      expect(stateNow(slow, now).level).toBeCloseTo(stateNow(jar(), now).level, 5)
      expect(stateNow(setSlow(slow, false, now), now).level).toBeCloseTo(stateNow(jar(), now).level, 5)
    }
    const slow = setSlow(jar(), true, monday)
    expect(stateNow(slow, monday + 71 * HOUR).mood).toBe('hungry')
    expect(stateNow(slow, monday + 72 * HOUR).mood).toBe('neglected')
    expect(setSlow(slow, true, monday)).toBe(slow)
  })
})

describe('nothing dies', () => {
  it('whatever is done to him, in whatever order, he is one of six things and two feeds bring him back', () => {
    // Every path is made of these. Their order is walked with a small counter, so a failure can be run again.
    const steps = [
      (him: ReturnType<typeof gerald>, now: number, day: string) => feed(him, { flour: 7, water: 0 }, now, day),
      (him: ReturnType<typeof gerald>, now: number) => takeHalf(him, now),
      (him: ReturnType<typeof gerald>, now: number) => putInFridge(him, now),
      (him: ReturnType<typeof gerald>, now: number) => takeOutOfFridge(him, now),
      (him: ReturnType<typeof gerald>, now: number) => setSlow(him, !him.slow, now),
      (him: ReturnType<typeof gerald>) => him,
    ]
    const jumps = [MINUTE, 5 * HOUR, 30 * HOUR, 90 * DAY, -3 * DAY]
    const moods = new Set<string>()
    for (let path = 0; path < 3000; path++) {
      let him = gerald()
      let now = monday
      for (let step = 0, seed = path * 7919 + 13; step < 8; step++, seed = (seed * 48271) % 2147483647) {
        now += jumps[seed % jumps.length]!
        him = steps[seed % steps.length]!(him, now, new Date(now).toISOString().slice(0, 10))
        const { mood, level } = stateNow(him, now)
        moods.add(mood)
        expect(Number.isFinite(level) && level >= 0 && level <= LEVELS.doubled).toBe(true)
      }
      him = takeOutOfFridge(him, now)
      const later = Math.max(now, him.fedAt) + 4 * HOUR
      him = feed(him, USUAL, later, new Date(later).toISOString().slice(0, 10))
      him = feed(him, USUAL, later + 4 * HOUR, new Date(later + 4 * HOUR).toISOString().slice(0, 10))
      expect(stateNow(him, later + 4 * HOUR).mood).toBe('justFed')
    }
    expect([...moods].sort()).toEqual(['doubled', 'hungry', 'justFed', 'neglected', 'rising', 'settled'])
  })
})
