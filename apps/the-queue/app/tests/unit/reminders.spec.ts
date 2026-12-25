import type { Queue } from '@ld/the-queue-core'
import { newQueue, REMINDER } from '@ld/the-queue-core'
import { describe, expect, it } from 'vitest'
import { planReminders } from '@/lib/reminders'

const HOUR = 60 * 60 * 1000
const at = (hour: number, minute = 0) => new Date(2026, 11, 16, hour, minute).getTime()
const hourOf = (time: number) => new Date(time).getHours()

/** Along the bypass, with nothing to spend and money coming in while they're away. */
const queue: Queue = { ...newQueue(0), place: 3, people: 12_000, arrivals: 9, takings: 1.2, money: 0, bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets'], reached: [0, 60, 360, 1080] }

describe('the reminder', () => {
  it('says what they can afford and nothing else', () => {
    const [first] = planReminders(queue, at(10), [])
    expect(first?.body).toMatch(/^You can afford (?:the|a) .+\. No rush\.$/)
  })

  it('comes twice a day at most, however often they leave', () => {
    // 1. Set up: leaving at ten in the morning brings two
    const morning = planReminders(queue, at(10), [])
    expect(morning).toHaveLength(REMINDER.mostADay)
    // 2. Do one thing: leave again in the afternoon, once those have come
    const sent = morning.map(plan => plan.at)
    const afternoon = planReminders(queue, at(18), sent)
    // 3. Check: no more until tomorrow
    expect(afternoon.filter(plan => new Date(plan.at).getDate() === 16)).toEqual([])
  })

  it('never comes between nine at night and eight in the morning', () => {
    for (let hour = 0; hour < 24; hour++) {
      for (const plan of planReminders(queue, at(hour, 30), [])) {
        expect(hourOf(plan.at), `left at ${hour}:30`).toBeGreaterThanOrEqual(REMINDER.quietUntil)
        expect(hourOf(plan.at), `left at ${hour}:30`).toBeLessThan(REMINDER.quietFrom)
      }
    }
  })

  it('saves up a night’s worth into one', () => {
    const night = planReminders(queue, at(23), [])
    expect(night).toHaveLength(1)
    expect(night[0]!.at).toBe(at(8) + 24 * HOUR)
  })

  it('says nothing when there’ll be nothing new to buy', () => {
    expect(planReminders({ ...queue, arrivals: 0.001, takings: 0.0001 }, at(10), [])).toEqual([])
  })
})
