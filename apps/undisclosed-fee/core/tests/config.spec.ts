import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG as config, parseConfig } from '../src/config'
import { compareNames } from '../src/names'
import { rankDay } from '../src/tables'

describe('reading a saved config', () => {
  it('keeps the rest of a section when only part of it is changed', () => {
    const parsed = parseConfig({ league: { maxMembers: 30 }, notifications: { maxPerDay: 2 } })
    expect(parsed.league).toEqual({ ...config.league, maxMembers: 30 })
    expect(parsed.notifications).toEqual({ ...config.notifications, maxPerDay: 2 })
    expect(parsed.storyCards).toEqual(config.storyCards)
  })

  it('keeps the other jokes when one tag is changed', () => {
    const parsed = parseConfig({ misses: { copy: { flop: { tag: 'Dud' } } } })
    expect(parsed.misses.copy.flop).toEqual({ ...config.misses.copy.flop, tag: 'Dud' })
    expect(parsed.misses.copy.late).toEqual(config.misses.copy.late)
    expect(parsed.misses.bigNameFame).toBe(config.misses.bigNameFame)
  })

  it('replaces a list whole', () => {
    expect(parseConfig({ reactions: ['🔥'] }).reactions).toEqual(['🔥'])
  })

  it('refuses a value of the wrong type, wherever it is', () => {
    expect(() => parseConfig({ answerSeconds: '30' })).toThrow(/answerSeconds must be a number/)
    expect(() => parseConfig({ league: null })).toThrow(/league must be an object/)
    expect(() => parseConfig({ reactions: '🔥' })).toThrow(/reactions must be a list/)
    expect(() => parseConfig({ notifications: { maxPerDay: Number.NaN } })).toThrow(/notifications\.maxPerDay must be a number/)
    const bands = config.bands.map((band, i) => (i === 0 ? { ...band, minShare: '0.25' } : band))
    expect(() => parseConfig({ bands })).toThrow(/bands\[0\]\.minShare must be a number/)
    expect(() => parseConfig({ misses: { copy: { flop: { lines: [1] } } } })).toThrow(/misses\.copy\.flop\.lines\[0\] must be a string/)
  })

  it('refuses a band it does not know, or one used twice', () => {
    const renamed = config.bands.map((band, i) => (i === 0 ? { ...band, id: 'galactico' } : band))
    expect(() => parseConfig({ bands: renamed })).toThrow(/band id/)
    const twice = config.bands.map((band, i) => (i === 1 ? { ...band, id: 'marquee' } : band))
    expect(() => parseConfig({ bands: twice })).toThrow(/band id/)
  })

  it('refuses anything that is not an object, and drops fields it does not know', () => {
    expect(() => parseConfig('{}')).toThrow(/must be an object/)
    expect(() => parseConfig([])).toThrow(/must be an object/)
    expect(parseConfig({ retired: true })).not.toHaveProperty('retired')
  })
})

describe('alphabetical order', () => {
  it('is British English on every device: Ø with the Os, not after Z as in Danish', () => {
    expect(['Zoë', 'émile', 'Ada', 'ada', 'Østerby'].sort(compareNames)).toEqual(['ada', 'Ada', 'émile', 'Østerby', 'Zoë'])
  })

  it('orders players yet to play by name', () => {
    const members = [{ userId: '1', name: 'Øyvind' }, { userId: '2', name: 'Zak' }, { userId: '3', name: 'Ola' }]
    expect(rankDay(members, new Map()).map(entry => entry.name)).toEqual(['Ola', 'Øyvind', 'Zak'])
  })
})
