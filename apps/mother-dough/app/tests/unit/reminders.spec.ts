import type { Starter } from '@ld/mother-dough-core'
import { DAY, HOUR, newJar, timesOf } from '@ld/mother-dough-core'
import { describe, expect, it } from 'vitest'
import { planReminders } from '@/lib/services/reminders'

/** Fed at an hour of Boxing Day, here, wherever here is. */
function fedAt(hour: number, more: Partial<Starter> = {}): Starter {
  const now = new Date(2026, 11, 26, hour).getTime()
  return { ...newJar(now, '2026-12-26'), id: 's1', name: 'Gerald', parent: null, born: now - 9 * DAY, ...more }
}
const hourOf = (at: number) => new Date(at).getHours()

describe('what goes in the phone’s diary', () => {
  it('is one when he has doubled and one when he is hungry, with his name in both', () => {
    const plans = planReminders(fedAt(9), new Date(2026, 11, 26, 9).getTime())
    expect(plans.map(({ type }) => type)).toEqual(['doubled', 'hungry'])
    expect(plans.every(({ title }) => title.startsWith('Gerald’s'))).toBe(true)
  })

  it('is never at night, whatever hour he is fed', () => {
    for (let hour = 0; hour < 24; hour++) {
      const starter = fedAt(hour)
      const plans = planReminders(starter, starter.fedAt)
      expect(plans.length).toBeLessThanOrEqual(2)
      for (const { at, type } of plans)
        expect(hourOf(at) >= 8 && hourOf(at) < 21, `fed at ${hour}, ${type} at ${hourOf(at)}`).toBe(true)
    }
  })

  it('leaves out one that waited for the morning and isn’t true any more', () => {
    // Doubled in the small hours, and sunk back long before eight.
    const starter = fedAt(16)
    const { sinksAt } = timesOf(starter, 1)
    expect(hourOf(sinksAt)).toBeLessThan(8)
    expect(planReminders(starter, starter.fedAt).map(({ type }) => type)).not.toContain('doubled')
  })

  it('leaves you alone for the eight weeks he can stay in the fridge', () => {
    const starter = fedAt(9)
    const [first] = planReminders({ ...starter, fridgeSince: starter.fedAt + HOUR }, starter.fedAt + HOUR)
    expect(first!.type).toBe('hungry')
    expect(first!.at).toBeGreaterThan(starter.fedAt + 56 * DAY)
  })
})
