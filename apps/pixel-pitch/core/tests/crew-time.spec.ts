import { describe, expect, it } from 'vitest'
import { crewMoment, crewWeek, crewWeekday, crewWeekStart, DEFAULT_CONFIG, duelSchedule, evenSnapshot, generateCatalogue, isSummerTime, localDay, localInstant, newClubState, playSnapshots, sameSnapshot, snapshotAt, snapshotScore, superSchedule, takeSnapshot } from '../src'

const config = DEFAULT_CONFIG
const clock = config.crews.clock
const iso = (at: number) => new Date(at).toISOString()

describe('the crews\' clock: UK time with summer time', () => {
  it('runs summer time from the last Sunday in March to the last Sunday in October, at 01:00 UTC', () => {
    expect(isSummerTime(Date.UTC(2026, 2, 29, 0, 59), clock)).toBe(false)
    expect(isSummerTime(Date.UTC(2026, 2, 29, 1, 0), clock)).toBe(true)
    expect(isSummerTime(Date.UTC(2026, 9, 25, 0, 59), clock)).toBe(true)
    expect(isSummerTime(Date.UTC(2026, 9, 25, 1, 0), clock)).toBe(false)
    expect(isSummerTime(Date.UTC(2027, 2, 28, 1, 0), clock)).toBe(true)
    expect(isSummerTime(Date.UTC(2026, 6, 1), { ...clock, summerTime: 'none' })).toBe(false)
  })

  it('keeps a 20:00 kick-off at 20:00 local in winter and summer', () => {
    const winterMonday = localDay(Date.UTC(2026, 10, 30, 12), clock)
    const summerMonday = localDay(Date.UTC(2026, 5, 1, 12), clock)
    expect(iso(localInstant(winterMonday, 20, 0, clock))).toBe('2026-11-30T20:00:00.000Z')
    expect(iso(localInstant(summerMonday, 20, 0, clock))).toBe('2026-06-01T19:00:00.000Z')
  })

  it('gets the change-over weekends right', () => {
    const at = (year: number, month: number, day: number) => localInstant(localDay(Date.UTC(year, month, day, 12), clock), 20, 0, clock)
    expect(iso(at(2026, 2, 28))).toBe('2026-03-28T20:00:00.000Z')
    expect(iso(at(2026, 2, 29))).toBe('2026-03-29T19:00:00.000Z')
    expect(iso(at(2026, 9, 24))).toBe('2026-10-24T19:00:00.000Z')
    expect(iso(at(2026, 9, 25))).toBe('2026-10-25T20:00:00.000Z')
  })

  it('starts a crew week at Monday 00:00 local, which is Sunday 23:00 UTC in summer', () => {
    const summer = crewWeek(Date.UTC(2026, 5, 3, 12), config)
    expect(iso(crewWeekStart(summer, config))).toBe('2026-05-31T23:00:00.000Z')
    expect(crewWeek(Date.UTC(2026, 4, 31, 23, 30), config)).toBe(summer)
    expect(crewWeek(Date.UTC(2026, 4, 31, 22, 30), config)).toBe(summer - 1)
    expect(crewWeekday(Date.UTC(2026, 4, 31, 23, 30), config)).toBe(0)
    expect(iso(crewMoment(summer, 5, 19, config))).toBe('2026-06-06T18:00:00.000Z')
  })

  it('lays out a week: six duel days revealed at 18:00 and kicking off at 20:00, and the Super Computer on Saturday at 19:00', () => {
    const week = crewWeek(Date.UTC(2026, 10, 30, 12), config)
    const days = duelSchedule(week, config)
    expect(days.map(day => iso(day.kickoffAt))).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'].map(date => `${date}T20:00:00.000Z`))
    expect(days.every(day => day.kickoffAt - day.revealAt === 2 * 3_600_000)).toBe(true)
    expect(iso(superSchedule(week, config).kickoffAt)).toBe('2026-12-05T19:00:00.000Z')
    expect(iso(superSchedule(week, config).joinedBy)).toBe('2026-12-04T00:00:00.000Z')
  })
})

describe('line-up snapshots', () => {
  const catalogue = generateCatalogue(config)
  const byId = new Map(catalogue.map(player => [player.id, player]))
  const players = (id: string) => byId.get(id)
  const cards = catalogue.slice(0, 5).map((player, index) => ({ id: `c${index}`, playerId: player.id, stars: 1, trained: 0, copies: 0 }))
  const state = { ...newClubState(0, config), lineup: cards.map(card => card.id) }

  it('take the fielded five, and only a change to the side counts as a change', () => {
    const snapshot = takeSnapshot(state, cards, players, config)
    expect(snapshot.players.filter(Boolean)).toHaveLength(5)
    expect(snapshot.names.filter(Boolean)).toHaveLength(5)
    expect(sameSnapshot(snapshot, takeSnapshot(state, cards, players, config))).toBe(true)
    expect(sameSnapshot(snapshot, { ...snapshot, names: ['x', 'x', 'x', 'x', 'x'] })).toBe(true)
    expect(sameSnapshot(snapshot, takeSnapshot({ ...state, formation: '3-1' }, cards, players, config))).toBe(false)
    const trained = cards.map((card, index) => (index === 0 ? { ...card, trained: 1 } : card))
    expect(sameSnapshot(snapshot, takeSnapshot(state, trained, players, config))).toBe(false)
  })

  it('in force at a moment is the last one taken at or before it', () => {
    const history = [{ at: 100, id: 'a' }, { at: 300, id: 'c' }, { at: 200, id: 'b' }]
    expect(snapshotAt(history, 50)).toBeNull()
    expect(snapshotAt(history, 100)?.id).toBe('a')
    expect(snapshotAt(history, 250)?.id).toBe('b')
    expect(snapshotAt(history, 999)?.id).toBe('c')
  })

  it('of five equal players in position from five places score exactly their rating', () => {
    expect(snapshotScore(evenSnapshot('1-2-1', 82), config)).toBeCloseTo(82, 9)
  })

  it('play the same match for the same seed', () => {
    const a = evenSnapshot('2-2', 80)
    const b = evenSnapshot('3-1', 78)
    expect(playSnapshots(a, b, 'seed-1', config)).toEqual(playSnapshots(a, b, 'seed-1', config))
  })
})

describe('comparing snapshots', () => {
  it('ignores the order a stored copy keeps its keys in', () => {
    const snapshot = evenSnapshot('2-2', 70)
    const stored = { ...snapshot, players: snapshot.players.map(player => (player ? { team: player.team, rating: player.rating, nation: player.nation, position: player.position } : null)) }
    expect(sameSnapshot(snapshot, JSON.parse(JSON.stringify(stored)))).toBe(true)
    expect(sameSnapshot(snapshot, { ...stored, players: stored.players.map((player, slot) => (slot === 0 && player ? { ...player, rating: 71 } : player)) })).toBe(false)
  })
})
