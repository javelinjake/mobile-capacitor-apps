import type { DayTotals } from '../src/play'
import { describe, expect, it } from 'vitest'
import { football } from '../src/editions/football'
import { dayWinners, percentBeaten, rankDay, rankWeek } from '../src/tables'

const config = football.config

function day(totalSpend: number, panicBuys = 0, totalTimeMs = 50_000, finished = true): DayTotals {
  return { totalSpend, panicBuys, totalTimeMs, answered: finished ? 5 : 2, finished }
}

const members = [{ userId: 'rich', name: 'Rich' }, { userId: 'jake', name: 'Jake' }, { userId: 'tom', name: 'Tom' }, { userId: 'adam', name: 'Adam' }]

describe('today table', () => {
  it('ranks lowest spend first and lists unfinished members after, unranked', () => {
    const table = rankDay(members, new Map([['jake', day(107)], ['rich', day(93)], ['tom', day(190, 2)], ['adam', day(20, 0, 1, false)]]))
    expect(table.map(e => [e.name, e.rank, e.spend])).toEqual([['Rich', 1, 93], ['Jake', 2, 107], ['Tom', 3, 190], ['Adam', null, null]])
    expect(dayWinners(table)).toEqual(['rich'])
  })

  it('splits a tie by fewer panic buys, then faster time, and shares a rank only when all three match', () => {
    const table = rankDay(members, new Map([['rich', day(100, 1)], ['jake', day(100, 0, 60_000)], ['tom', day(100, 0, 40_000)], ['adam', day(100, 0, 40_000)]]))
    expect(table.map(e => [e.name, e.rank])).toEqual([['Tom', 1], ['Adam', 1], ['Jake', 3], ['Rich', 4]])
    expect(dayWinners(table).sort()).toEqual(['adam', 'tom'])
  })
})

describe('week table', () => {
  const days = ['2026-11-30', '2026-12-01', '2026-12-02']

  it('charges a missed day £250m so skipping never beats playing', () => {
    const results = new Map([
      ['rich', new Map([['2026-11-30', day(200)], ['2026-12-01', day(200)]])],
      ['jake', new Map([['2026-11-30', day(10)]])],
    ])
    const week = rankWeek({ members: members.slice(0, 2), days, todayKey: '2026-12-02', results, config })
    expect(week.map(e => [e.name, e.spend, e.daysMissed])).toEqual([['Rich', 400, 0], ['Jake', 260, 1]].sort((a, b) => (a[1] as number) - (b[1] as number)))
  })

  it('counts today only once it is finished', () => {
    const results = new Map([
      ['rich', new Map([['2026-12-02', day(60)]])],
      ['jake', new Map([['2026-12-02', day(5, 0, 1, false)]])],
    ])
    const week = rankWeek({ members: members.slice(0, 2), days: ['2026-12-02'], todayKey: '2026-12-02', results, config })
    expect(week.find(e => e.userId === 'rich')).toMatchObject({ spend: 60, todayCounted: true })
    expect(week.find(e => e.userId === 'jake')).toMatchObject({ spend: 0, todayCounted: false })
  })
})

describe('percent beaten', () => {
  it('is the share of others who spent more', () => {
    expect(percentBeaten(100, [50, 120, 150, 100])).toBe(50)
    expect(percentBeaten(100, [])).toBeNull()
  })
})
