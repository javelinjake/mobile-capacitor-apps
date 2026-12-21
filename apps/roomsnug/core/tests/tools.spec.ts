import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { addClockSample, clockOffset, clockSample, configProblems, countPoints, decodePoints, DEFAULT_CONFIG, encodePoints, generateCode, isRoomCode, makeStroke, normaliseCode, simplify, strokesProblem } from '../src'

const config = DEFAULT_CONFIG

describe('room codes', () => {
  it('are five consonants, so a code cannot spell a word', () => {
    const rng = createRng('codes')
    for (let index = 0; index < 200; index++) {
      const code = generateCode(rng, config)
      expect(code).toMatch(/^[BCDFGHJ-NP-TVWXZ]{5}$/)
      expect(isRoomCode(code, config)).toBe(true)
    }
  })

  it('are accepted in any case, ignoring letters outside the alphabet', () => {
    expect(normaliseCode('bktrm', config)).toBe('BKTRM')
    expect(normaliseCode(' b-k t.r/m ', config)).toBe('BKTRM')
    expect(normaliseCode('BAKETRIM', config)).toBe('BKTRM')
    expect(isRoomCode('BKTR', config)).toBe(false)
    expect(isRoomCode('BAKER', config)).toBe(false)
  })
})

describe('clock sync', () => {
  it('uses the sample with the shortest round trip', () => {
    expect(clockSample(1_000, 6_050, 1_100)).toEqual({ offset: 5_000, roundTrip: 100 })
    let samples = addClockSample([], clockSample(1_000, 6_300, 1_500), 8)
    samples = addClockSample(samples, clockSample(2_000, 7_020, 2_040), 8)
    samples = addClockSample(samples, clockSample(3_000, 8_200, 3_300), 8)
    expect(clockOffset(samples)).toBe(5_000)
    expect(clockOffset([])).toBe(0)
  })

  it('keeps only the newest samples', () => {
    let samples = addClockSample([], clockSample(0, 5, 10), 2)
    samples = addClockSample(samples, clockSample(0, 5, 10), 2)
    samples = addClockSample(samples, clockSample(0, 5, 10), 2)
    expect(samples).toHaveLength(2)
  })
})

describe('strokes', () => {
  it('stores the first point absolute and the rest as differences', () => {
    const points: [number, number][] = [[10, 20], [15, 18], [15, 30]]
    expect(encodePoints(points)).toEqual([10, 20, 5, -2, 0, 12])
    expect(decodePoints(encodePoints(points))).toEqual(points)
  })

  it('simplifies a straight line to its ends and keeps a corner', () => {
    const straight: [number, number][] = Array.from({ length: 50 }, (_, index) => [index * 4, 100 + (index % 2)])
    expect(simplify(straight, 2)).toHaveLength(2)
    const corner: [number, number][] = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100]]
    expect(simplify(corner, 2)).toEqual([[0, 0], [100, 0], [100, 100]])
  })

  it('makes a stroke on the grid in whole numbers', () => {
    const stroke = makeStroke([[-20, 10.4], [500.6, 450.2], [1200, 950]], 2, 1, config.doodle)
    expect(stroke.color).toBe(2)
    expect(decodePoints(stroke.points)).toEqual([[0, 10], [501, 450], [1000, 900]])
    expect(strokesProblem([stroke], config.doodle)).toBeNull()
    expect(countPoints([stroke])).toBe(3)
  })

  it('enforces the limits a server must', () => {
    const one = { color: 0, width: 0, points: [1, 1] }
    expect(strokesProblem('x', config.doodle)).toBe('not a list')
    expect(strokesProblem(Array.from({ length: 301 }, () => one), config.doodle)).toBe('too many strokes')
    expect(strokesProblem([{ ...one, color: 8 }], config.doodle)).toBe('unknown pen')
    expect(strokesProblem([{ ...one, width: 3 }], config.doodle)).toBe('unknown width')
    expect(strokesProblem([{ ...one, points: [1] }], config.doodle)).toMatch(/pairs/)
    expect(strokesProblem([{ ...one, points: [1.5, 2] }], config.doodle)).toMatch(/pairs/)
    expect(strokesProblem([{ ...one, points: [1, 1, -5, 0] }], config.doodle)).toBe('a point is off the grid')
    expect(strokesProblem([{ ...one, html: '<img>' }], config.doodle)).toBe('a stroke has unknown fields')
    const long = { color: 0, width: 0, points: Array.from({ length: 4_002 * 2 }, (_, index) => (index < 2 ? 5 : 0)) }
    expect(strokesProblem([long], config.doodle)).toBe('too many points')
    // Under the point limit but over 32 KB once written out.
    const wide = Array.from({ length: 300 }, () => ({ color: 0, width: 0, points: [500, 450, ...Array.from({ length: 24 }, (_, index) => (Math.floor(index / 2) % 2 === 0 ? 100 : -100))] }))
    expect(strokesProblem(wide, config.doodle)).toBe('too large')
  })
})

describe('config', () => {
  it('ships valid, and says what is wrong when it is not', () => {
    expect(configProblems(config)).toEqual([])
    expect(configProblems({ ...config, codes: { alphabet: 'ABCD', length: 5 } })).toContain('codes.alphabet must be distinct consonants')
    expect(configProblems({ ...config, doodle: { ...config.doodle, minPlayers: 2 } })).toHaveLength(1)
  })
})
