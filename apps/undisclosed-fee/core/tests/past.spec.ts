import { describe, expect, it } from 'vitest'
import { parseConfig } from '../src/config'
import { dayCloses, gameDeadline, slotForDay } from '../src/day'
import { football } from '../src/editions/football'
import { liveDays, pastDaysOpen, pastDaysShown, pastDayWindow, pastDeadline } from '../src/past'

const config = football.config

const MINUTE = 60_000
const noon = Date.parse('2026-12-10T12:00:00Z')
/** Content that never repeats: each day has its own five. */
const dated = (day: string) => [1, 2, 3, 4, 5].map(n => `${day}-q${n}`)
/** Content that rotates five slots, like the seed. */
const rotating = (day: string) => [1, 2, 3, 4, 5].map(n => `slot${slotForDay(day, 5)}-q${n}`)
const none = new Map<string, never>()

describe('which days can be played as a past day', () => {
  it('is the days before today, newest first, as many as the config says', () => {
    expect(pastDayWindow(noon, config)).toEqual(['2026-12-09', '2026-12-08', '2026-12-07', '2026-12-06', '2026-12-05', '2026-12-04', '2026-12-03'])
    expect(pastDayWindow(noon, { ...config, pastDays: 2 })).toEqual(['2026-12-09', '2026-12-08'])
    expect(pastDayWindow(noon, { ...config, pastDays: 0 })).toEqual([])
  })

  it('never has today, and has yesterday only once its grace is over', () => {
    const midnight = dayCloses('2026-12-09')
    expect(pastDayWindow(midnight + MINUTE, config)[0]).toBe('2026-12-08')
    expect(pastDayWindow(gameDeadline('2026-12-09', config), config)[0]).toBe('2026-12-08')
    expect(pastDayWindow(gameDeadline('2026-12-09', config) + 1, config)[0]).toBe('2026-12-09')
    expect(pastDayWindow(noon, config)).not.toContain('2026-12-10')
    expect(liveDays(midnight + MINUTE, config)).toEqual(['2026-12-10', '2026-12-09'])
    expect(liveDays(gameDeadline('2026-12-09', config) + 1, config)).toEqual(['2026-12-10'])
  })

  it('keeps whole days across the October clock change', () => {
    // Clocks went back on Sunday 25 October 2026: that day was 25 hours long.
    const monday = Date.parse('2026-10-26T12:00:00Z')
    expect(pastDayWindow(monday, config).slice(0, 3)).toEqual(['2026-10-25', '2026-10-24', '2026-10-23'])
    // Just after midnight UK time on the 25th (still summer time, so 23:00 UTC the day before).
    expect(pastDayWindow(Date.parse('2026-10-24T23:20:00Z'), config)[0]).toBe('2026-10-24')
    expect(pastDeadline('2026-10-18', config)).toBe(dayCloses('2026-10-25') + config.finishGraceMinutes * MINUTE)
    expect(dayCloses('2026-10-25')).toBe(Date.parse('2026-10-26T00:00:00Z'))
  })

  it('lets a started past day run until it leaves the window, plus the grace', () => {
    const day = '2026-12-03'
    expect(pastDayWindow(dayCloses('2026-12-10') - 1, config)).toContain(day)
    expect(pastDayWindow(dayCloses('2026-12-10') + 20 * MINUTE, config)).not.toContain(day)
    expect(pastDeadline(day, config)).toBe(dayCloses('2026-12-10') + config.finishGraceMinutes * MINUTE)
  })

  it('takes pastDays from the config, 0 to 14 whole days', () => {
    expect(parseConfig({}, football).pastDays).toBe(7)
    expect(parseConfig({ pastDays: 0 }, football).pastDays).toBe(0)
    expect(() => parseConfig({ pastDays: 15 }, football)).toThrow(/pastDays/)
    expect(() => parseConfig({ pastDays: 1.5 }, football)).toThrow(/pastDays/)
    expect(() => parseConfig({ pastDays: -1 }, football)).toThrow(/pastDays/)
  })
})

describe('what each past day is to a player', () => {
  it('marks a day really played, played late, started or open', () => {
    const entries = pastDaysOpen({
      now: noon,
      config,
      questionsFor: dated,
      played: new Map([['2026-12-09', { totalSpend: 62 }], ['2026-12-06', { totalSpend: 0 }]]),
      past: new Map([
        ['2026-12-08', { totalSpend: 80, finished: true, questionIds: dated('2026-12-08') }],
        ['2026-12-07', { totalSpend: 40, finished: false, questionIds: dated('2026-12-07') }],
      ]),
    })
    expect(entries.slice(0, 5)).toEqual([
      { day: '2026-12-09', status: 'played', totalSpend: 62 },
      { day: '2026-12-08', status: 'past-played', totalSpend: 80 },
      { day: '2026-12-07', status: 'started', totalSpend: 40 },
      // A real game counts as played however far it got: it cannot be played again.
      { day: '2026-12-06', status: 'played', totalSpend: 0 },
      { day: '2026-12-05', status: 'open', totalSpend: null },
    ])
    expect(pastDaysShown(entries)).toHaveLength(7)
  })

  it('never offers a day that has today\'s five, or one already in the list', () => {
    const entries = pastDaysOpen({ now: noon, config, questionsFor: rotating, played: none, past: none })
    expect(entries.map(entry => entry.status)).toEqual(['open', 'open', 'open', 'open', 'repeat', 'repeat', 'repeat'])
    // Five days back has today's questions.
    expect(rotating(entries[4]!.day)).toEqual(rotating('2026-12-10'))
    expect(pastDaysShown(entries).map(entry => entry.day)).toEqual(['2026-12-09', '2026-12-08', '2026-12-07', '2026-12-06'])
  })

  it('holds back a day with the five of a game still in its grace', () => {
    const justAfterMidnight = dayCloses('2026-12-09') + MINUTE
    const entries = pastDaysOpen({ now: justAfterMidnight, config, questionsFor: rotating, played: none, past: none })
    // Yesterday is not in the list yet; the days with today's five and with yesterday's are both held back.
    expect(entries.map(entry => entry.day)[0]).toBe('2026-12-08')
    expect(entries.find(entry => entry.day === '2026-12-05')!.status).toBe('repeat')
    expect(entries.find(entry => entry.day === '2026-12-04')!.status).toBe('repeat')
  })

  it('stops a started past day whose questions have come round again', () => {
    const day = '2026-12-05'
    const entries = pastDaysOpen({ now: noon, config, questionsFor: rotating, played: none, past: new Map([[day, { totalSpend: 12, finished: false, questionIds: rotating(day) }]]) })
    expect(entries.find(entry => entry.day === day)!.status).toBe('repeat')
  })

  it('judges a started day by the questions it was started with', () => {
    const day = '2026-12-08'
    const entries = pastDaysOpen({ now: noon, config, questionsFor: dated, played: none, past: new Map([[day, { totalSpend: 12, finished: false, questionIds: dated('2026-12-10') }]]) })
    expect(entries.find(entry => entry.day === day)!.status).toBe('repeat')
  })

  it('says so when a day has no content', () => {
    const entries = pastDaysOpen({ now: noon, config, questionsFor: day => (day === '2026-12-08' ? undefined : dated(day)), played: none, past: none })
    expect(entries.find(entry => entry.day === '2026-12-08')).toEqual({ day: '2026-12-08', status: 'unavailable', totalSpend: null })
    expect(pastDaysShown(entries)).toHaveLength(6)
  })
})
