import type { ReminderDay } from '@/lib/services/reminder-plan'
import { describe, expect, it } from 'vitest'
import { planReminders, reminderWords } from '@/lib/services/reminder-plan'
import { A_RESULT, saveWith } from './helpers'

const MORNING = 1_000_000
const DAY = 86_400_000
const DAYS: ReminderDay[] = [
  { wedding: { id: '2026-12-24', couple: ['priya', 'tom'] }, at: MORNING },
  { wedding: { id: '2026-12-25', couple: ['chloe', 'marcus'] }, at: MORNING + DAY },
  { wedding: { id: '2026-12-26', couple: ['bev', 'tony'] }, at: MORNING + 2 * DAY },
]
const ON = saveWith({ settings: { ...saveWith({}).settings, reminder: { on: true, at: 480 } } })

describe('the daily reminder', () => {
  // Nobody gets an alert they did not ask for.
  it('plans nothing until it is turned on', () => {
    expect(planReminders(saveWith({}), DAYS, 0)).toEqual([])
  })

  // It names the couple, and it always mentions Keith.
  it('plans one a day with that day’s couple in it', () => {
    const plans = planReminders(ON, DAYS, 0)
    expect(plans.map(plan => plan.at)).toEqual(DAYS.map(day => day.at))
    expect(plans[1]!.body).toBe('Chloe and Marcus are waiting. So is Keith.')
    expect(reminderWords(['priya', 'tom'])).toBe('Priya and Tom are waiting. So is Keith.')
  })

  // A reminder for a wedding already done is a nag, and one for this morning would go off at once.
  it('leaves out finished weddings and times that have gone', () => {
    const done = { ...ON, solved: { '2026-12-25': A_RESULT } }
    expect(planReminders(done, DAYS, MORNING).map(plan => plan.at)).toEqual([MORNING + 2 * DAY])
  })
})
