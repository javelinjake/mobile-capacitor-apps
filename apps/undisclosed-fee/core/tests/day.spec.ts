import { describe, expect, it } from 'vitest'
import { dayCloses, dayRolledSince, daysLeftInWeek, gameDay, gameDeadline, gameWeek, slotForDay, weekSoFar } from '../src/day'
import { football } from '../src/editions/football'

const config = football.config

describe('the game calendar', () => {
  it('turns the day at midnight UK time, in winter and in summer', () => {
    expect(gameDay(Date.parse('2026-12-02T23:59:59Z'))).toBe('2026-12-02')
    expect(gameDay(Date.parse('2026-12-03T00:00:00Z'))).toBe('2026-12-03')
    // British Summer Time: midnight in London is 23:00 UTC.
    expect(gameDay(Date.parse('2026-07-01T22:59:59Z'))).toBe('2026-07-01')
    expect(gameDay(Date.parse('2026-07-01T23:00:00Z'))).toBe('2026-07-02')
    expect(dayCloses('2026-07-01')).toBe(Date.parse('2026-07-01T23:00:00Z'))
  })

  it('gives a game the grace after midnight', () => {
    expect(gameDeadline('2026-12-02', config) - dayCloses('2026-12-02')).toBe(config.finishGraceMinutes * 60_000)
  })

  it('knows a copy fetched before midnight is yesterday\'s once the day has turned', () => {
    const at = (time: string) => Date.parse(time)
    const evening = { day: '2026-12-02', now: at('2026-12-02T21:00:00Z') }
    expect(dayRolledSince(evening, at('2026-12-02T23:59:59Z'), config)).toBe(false)
    expect(dayRolledSince(evening, at('2026-12-03T00:00:01Z'), config)).toBe(true)
    expect(dayRolledSince(evening, at('2026-12-03T09:00:00Z'), config)).toBe(true)
    // A game finished in the grace: its copy still says the 2nd, and is good until the grace ends.
    const inGrace = { day: '2026-12-02', now: at('2026-12-03T00:05:00Z') }
    expect(dayRolledSince(inGrace, at('2026-12-03T00:14:00Z'), config)).toBe(false)
    expect(dayRolledSince(inGrace, at('2026-12-03T00:16:00Z'), config)).toBe(true)
    // A copy from after its day has fully closed (a past day's result) never goes out of date.
    const old = { day: '2026-12-01', now: at('2026-12-02T10:00:00Z') }
    expect(dayRolledSince(old, at('2026-12-05T10:00:00Z'), config)).toBe(false)
    // Summer time: midnight in London is 23:00 UTC.
    expect(dayRolledSince({ day: '2026-07-01', now: at('2026-07-01T22:00:00Z') }, at('2026-07-01T23:00:01Z'), config)).toBe(true)
  })

  it('runs weeks Monday to Sunday, across the October clock change', () => {
    // Clocks went back on Sunday 25 October 2026.
    expect(gameWeek('2026-10-25')).toBe('2026-10-19')
    expect(gameWeek('2026-10-26')).toBe('2026-10-26')
    expect(weekSoFar('2026-10-25')).toEqual(['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25'])
    expect(daysLeftInWeek('2026-10-25')).toBe(0)
    expect(daysLeftInWeek('2026-10-26')).toBe(6)
    // The 25th was 25 hours long, and still one game day.
    expect(dayCloses('2026-10-25') - dayCloses('2026-10-24')).toBe(25 * 3_600_000)
  })

  it('rotates content slots one a day', () => {
    const slots = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'].map(day => slotForDay(day, 5))
    expect(new Set(slots.slice(0, 5)).size).toBe(5)
    expect(slots[5]).toBe(slots[0])
  })
})
