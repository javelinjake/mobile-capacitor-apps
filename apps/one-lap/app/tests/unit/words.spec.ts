import { describe, expect, it } from 'vitest'
import { mix } from '@/lib/sounds/engine'
import { mapLines } from '@/lib/track-map'
import { clockLeft, dareWords, listNames, longDate, timeLeft } from '@/lib/words'
import { TRACK } from './laps'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

describe('time left', () => {
  it.each([
    [5 * HOUR + 42 * MINUTE, '5 hours left', '5:42', 'Beat that. You’ve got five hours.'],
    [HOUR, '1 hour left', '1:00', 'Beat that. You’ve got one hour.'],
    [59 * MINUTE + 59_000, '59 minutes left', '0:59', 'Beat that. You’ve got 59 minutes.'],
    [MINUTE, '1 minute left', '0:01', 'Beat that. You’ve got one minute.'],
    [59_000, 'less than a minute left', '59s', 'Beat that. You’ve got one minute.'],
    [-5, 'less than a minute left', '0s', 'Beat that. You’ve got one minute.'],
  ])('%i ms', (ms, words, clock, dare) => {
    expect([timeLeft(ms), clockLeft(ms), dareWords(ms)]).toEqual([words, clock, dare])
  })
})

it('names a day and a list of people', () => {
  expect(longDate('2026-12-24')).toBe('Thursday 24 December')
  expect(listNames([])).toBe('')
  expect(listNames(['Sam'])).toBe('Sam')
  expect(listNames(['Sam', 'Theo', 'Priya'])).toBe('Sam, Theo and Priya')
  expect(listNames(['Sam', 'Theo', 'Priya', 'Leah', 'Dad', 'Kofi'])).toBe('Sam, Theo, Priya and 3 others')
})

it('draws a map that stays inside its box, road and all', () => {
  const road = 20
  const { road: line } = mapLines(TRACK.points, 340, 296, road)
  const numbers = line.match(/-?[\d.]+/g)!.map(Number)
  const [xs, ys] = [numbers.filter((_, i) => i % 2 === 0), numbers.filter((_, i) => i % 2 === 1)]
  expect(Math.min(...xs, ...ys)).toBeGreaterThanOrEqual(road / 2)
  expect(Math.max(...xs)).toBeLessThanOrEqual(340 - road / 2)
  expect(Math.max(...ys)).toBeLessThanOrEqual(296 - road / 2)
})

describe('the engine', () => {
  const going = { speed: 200, slide: 0, isOnSand: false, side: 0, ghost: null }

  it('rises with speed and dips in a slide', () => {
    expect(mix({ ...going, speed: 230 }).pitch).toBeGreaterThan(mix({ ...going, speed: 90 }).pitch)
    expect(mix({ ...going, slide: 110 }).pitch).toBeLessThan(mix(going).pitch)
  })

  it('rumbles on the side you are running wide on, and not in the middle', () => {
    expect(mix(going).rumble).toBe(0)
    const [left, right] = [mix({ ...going, side: -0.95 }), mix({ ...going, side: 0.95 })]
    expect(left.rumble).toBeGreaterThan(0)
    expect(left.pan).toBeLessThan(0)
    expect(right.pan).toBeGreaterThan(0)
  })

  it('lets you hear yourself getting away', () => {
    const [near, far] = [40, 300].map(apart => mix({ ...going, ghost: { speed: 200, apart } }).ghost)
    expect(near).toBeGreaterThan(far!)
    expect(near).toBeLessThan(mix(going).engine)
  })
})
