import { describe, expect, it } from 'vitest'
import { canManage, crewMotto, crewName, crewNameKey, crewStrength, crewsUnlocked, crewUnlockName, crewWeek, crewWeekStart, DEFAULT_CONFIG, isGameRuleError, joinFrom, parseConfig, pickCrewFor, rankCrews, successor } from '../src'

const config = DEFAULT_CONFIG
const DAY = 86_400_000
// Monday 30 November 2026, midday UTC.
const MONDAY = Date.UTC(2026, 10, 30, 12)

describe('crews: who may use them', () => {
  it('open at Park League 1 (tier 3) and stay open all the way up', () => {
    expect(crewsUnlocked(2, config)).toBe(false)
    expect(crewsUnlocked(3, config)).toBe(true)
    expect(crewsUnlocked(9, config)).toBe(true)
    expect(crewUnlockName(config)).toBe('Park League 1')
  })

  it('keep an older saved config valid: the crews section has defaults', () => {
    const { crews: _crews, ...older } = config
    expect(parseConfig(older).crews).toEqual(config.crews)
  })
})

describe('crew weeks', () => {
  it('run Monday to Sunday by the game\'s day', () => {
    const week = crewWeek(MONDAY, config)
    expect(crewWeek(MONDAY + 6 * DAY, config)).toBe(week)
    expect(crewWeek(MONDAY + 7 * DAY - 13 * 3_600_000, config)).toBe(week)
    expect(crewWeek(MONDAY + 7 * DAY, config)).toBe(week + 1)
    expect(crewWeek(MONDAY - DAY, config)).toBe(week - 1)
    expect(new Date(crewWeekStart(week, config)).toISOString()).toBe('2026-11-30T00:00:00.000Z')
  })

  it('let a player change crew once a week: after leaving, the next crew waits for Monday', () => {
    expect(joinFrom(null, MONDAY, config)).toBeNull()
    const leftWednesday = MONDAY + 2 * DAY
    expect(joinFrom(leftWednesday, leftWednesday + 3_600_000, config)).toBe(crewWeekStart(crewWeek(MONDAY, config) + 1, config))
    expect(joinFrom(leftWednesday, MONDAY + 7 * DAY, config)).toBeNull()
  })
})

describe('crew names', () => {
  it('are tidied and checked', () => {
    expect(crewName('  Harbour   Crew ', config)).toBe('Harbour Crew')
    expect(crewName('St. Mary\'s & Co-op', config)).toBe('St. Mary\'s & Co-op')
    for (const bad of ['ab', 'x'.repeat(21), '<script>', ' -dash first', 42]) {
      let error: unknown
      try {
        crewName(bad, config)
      }
      catch (caught) {
        error = caught
      }
      expect(isGameRuleError(error)).toBe(true)
    }
  })

  it('compare without case or punctuation, so no two crews look alike', () => {
    expect(crewNameKey('Harbour Crew')).toBe(crewNameKey('harbour-crew'))
    expect(crewNameKey('Harbour Crew')).not.toBe(crewNameKey('Harbour Crew 2'))
  })

  it('keep mottos to their length', () => {
    expect(crewMotto('  Up   the Harbour ', config)).toBe('Up the Harbour')
    expect(crewMotto('x'.repeat(100), config)).toHaveLength(config.crews.mottoMax)
    expect(crewMotto(undefined, config)).toBe('')
  })
})

describe('crew roles', () => {
  it('let the leader manage everyone else, and an officer only members', () => {
    expect(canManage('leader', 'officer')).toBe(true)
    expect(canManage('leader', 'member')).toBe(true)
    expect(canManage('leader', 'leader')).toBe(false)
    expect(canManage('officer', 'member')).toBe(true)
    expect(canManage('officer', 'officer')).toBe(false)
    expect(canManage('member', 'member')).toBe(false)
  })

  it('pass the lead to the first officer, else the longest-serving member', () => {
    const leader = { id: 'a', role: 'leader' as const, since: 1 }
    const officer = { id: 'b', role: 'officer' as const, since: 30 }
    const veteran = { id: 'c', role: 'member' as const, since: 5 }
    expect(successor([leader, officer, veteran])).toBe(officer)
    expect(successor([leader, veteran, { id: 'd', role: 'member', since: 9 }])).toBe(veteran)
    expect(successor([leader])).toBeNull()
  })
})

describe('finding a crew', () => {
  const crews = [
    { name: 'Far', joinMode: 'open' as const, members: 10, strength: 60 },
    { name: 'Near', joinMode: 'open' as const, members: 4, strength: 88 },
    { name: 'Near too', joinMode: 'request' as const, members: 12, strength: 88 },
    { name: 'Secret', joinMode: 'invite' as const, members: 5, strength: 90 },
    { name: 'Full', joinMode: 'open' as const, members: 20, strength: 89 },
  ]

  it('ranks crews with room closest in strength first, then bigger, and hides invite-only and full ones', () => {
    expect(rankCrews(crews, 89, config).map(crew => crew.name)).toEqual(['Near too', 'Near', 'Far'])
  })

  it('puts a player in the best open crew, or none', () => {
    expect(pickCrewFor(crews, 89, config)?.name).toBe('Near')
    expect(pickCrewFor(crews.filter(crew => crew.joinMode !== 'open'), 89, config)).toBeNull()
  })

  it('averages strength to one decimal', () => {
    expect(crewStrength([90, 85, 88])).toBe(87.7)
    expect(crewStrength([])).toBe(0)
  })
})
