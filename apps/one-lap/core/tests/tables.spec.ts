import type { TimedLap } from '../src'
import { describe, expect, it } from 'vitest'
import { daysOfWeek, pickGhosts, pointsFor, rankLaps, weekTable, winnersOf } from '../src'

const lap = (userId: string, steps: number, setAt = '2026-12-24T10:00:00Z'): TimedLap => ({ userId, steps, setAt })
const ids = (laps: TimedLap[]) => laps.map(one => one.userId)
const week = daysOfWeek('2026-12-21')
const crew = (names: string, since = '2026-12-01') => [...names].map(userId => ({ userId, since }))

describe('the day\'s table', () => {
  it('puts the quickest first, and whoever set it first when two are the same', () => {
    const table = rankLaps([lap('a', 2800), lap('b', 2700, '2026-12-24T12:00:00Z'), lap('c', 2700, '2026-12-24T11:59:59Z')])
    expect(ids(table)).toEqual(['c', 'b', 'a'])
  })
})

describe('picking ghosts', () => {
  const laps = [lap('leah', 2700), lap('sam', 2750), lap('me', 2800), lap('dev', 2900), lap('mia', 3000)]

  it('takes the ones just ahead before the ones behind', () => {
    expect(ids(pickGhosts(laps, 'me'))).toEqual(['sam', 'leah', 'dev'])
  })
  it('always takes the one you tapped', () => {
    expect(ids(pickGhosts(laps, 'me', 'mia'))).toEqual(['mia', 'sam', 'leah'])
  })
  it('starts with the slowest when you have not driven', () => {
    expect(ids(pickGhosts(laps, 'new'))).toEqual(['mia', 'dev', 'me'])
  })
  it('never races you against yourself, or against somebody with no lap', () => {
    expect(ids(pickGhosts([lap('me', 2800)], 'me', 'gone'))).toEqual([])
  })
})

describe('the week', () => {
  it('gives seven for first of seven and one for last', () => {
    expect([1, 2, 7].map(place => pointsFor(place, 7))).toEqual([7, 6, 1])
  })

  it('adds up the days, with nothing for a day somebody missed', () => {
    const laps: Record<string, TimedLap[]> = { [week[0]!]: [lap('a', 10), lap('b', 20)], [week[1]!]: [lap('b', 10)] }
    const rows = weekTable(crew('abc'), week, day => laps[day] ?? [])
    expect(rows.map(row => [row.userId, row.total, row.place])).toEqual([['b', 5, 1], ['a', 3, 2], ['c', 0, 3]])
    expect(rows[1]!.points).toEqual([3, null, null, null, null, null, null])
  })

  it('settles a tied time by who set it first, so the points differ', () => {
    const rows = weekTable(crew('ab'), week.slice(0, 1), () => [lap('a', 10, '2026-12-21T12:00:00Z'), lap('b', 10, '2026-12-21T11:00:00Z')])
    expect(rows.map(row => [row.userId, row.total])).toEqual([['b', 2], ['a', 1]])
  })

  it('shares a place, and the wing, when two are level', () => {
    const laps: Record<string, TimedLap[]> = { [week[0]!]: [lap('a', 10), lap('b', 20), lap('c', 30)], [week[1]!]: [lap('b', 10), lap('a', 20)] }
    const rows = weekTable(crew('abc'), week, day => laps[day] ?? [])
    expect(rows.map(row => row.place)).toEqual([1, 1, 3])
    expect(winnersOf(rows)).toEqual(['a', 'b'])
  })

  it('has no winner when nobody drives, or when only one person does', () => {
    expect(winnersOf(weekTable(crew('ab'), week, () => []))).toEqual([])
    expect(winnersOf(weekTable(crew('ab'), week, () => [lap('a', 10)]))).toEqual([])
    expect(winnersOf([])).toEqual([])
  })

  it('counts who was in the group that day, not who is in it now', () => {
    const members = [...crew('ab'), { userId: 'c', since: week[2]! }]
    const rows = weekTable(members, week.slice(0, 3), () => [lap('c', 5), lap('a', 10), lap('b', 20)])
    expect(rows.find(row => row.userId === 'a')!.points).toEqual([2, 2, 2])
    expect(rows.find(row => row.userId === 'c')!.points).toEqual([null, null, 3])
  })
})
