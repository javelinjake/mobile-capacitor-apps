import { afterEach, describe, expect, it } from 'vitest'
import { dayAt, hoursLeft, longDateName, momentOn, skipDays } from '@/lib/clock'
import { planReminders } from '@/lib/services/reminder-plan'

const at = (hour: number, minute = 0, day = 24) => new Date(2026, 11, day, hour, minute).getTime()

const daysSkipped = () => (Date.parse(`${dayAt(at(12))}T00:00Z`) - Date.parse('2026-12-24T00:00Z')) / 86_400_000
afterEach(() => skipDays(-daysSkipped()))

describe('today', () => {
  it('turns over at the phone’s own midnight', () => {
    expect([dayAt(at(23, 59)), dayAt(at(0, 0, 25))]).toEqual(['2026-12-24', '2026-12-25'])
  })

  it('counts whole hours to midnight, and never none', () => {
    expect([hoursLeft(at(9)), hoursLeft(at(18, 40)), hoursLeft(at(23, 30))]).toEqual([15, 5, 1])
  })

  it('says the day in full', () => {
    expect(longDateName('2026-12-24')).toBe('Thursday 24 December')
  })

  it('moves on with the playtest tools, and so do its moments', () => {
    skipDays(3)
    expect(dayAt(at(9))).toBe('2026-12-27')
    expect(momentOn('2026-12-27', 8 * 60)).toBe(at(8))
  })
})

describe('reminders', () => {
  const day = (date: number, hasPlayed = false) => ({ name: `Beach ${date}`, at: at(8, 0, date), hasPlayed })

  it('are for the mornings still to come', () => {
    const plans = planReminders([day(24), day(25), day(26)], at(9))
    expect(plans.map(({ title }) => title)).toEqual(['Today’s beach: Beach 25', 'Today’s beach: Beach 26'])
  })

  it('leave out a beach they have already had a go at', () => {
    expect(planReminders([day(25, true), day(26)], at(9))).toHaveLength(1)
  })
})
