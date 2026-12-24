import type { NotificationPlan } from '@ld/native/notification-plan'

/** Which alert it is. There is only one kind. */
export const REMINDER = 'todays-beach'

export interface ReminderDay {
  /** The beach's name. */
  name: string
  /** When to say so. */
  at: number
  hasPlayed: boolean
}

/** One a day for the days ahead. None for a time that has gone, and none for a beach they have already had a go at. */
export function planReminders(days: readonly ReminderDay[], now: number): NotificationPlan[] {
  return days.filter(({ at, hasPlayed }) => at > now && !hasPlayed).map(({ name, at }, index) => ({
    id: index + 1,
    type: REMINDER,
    at,
    title: `Today’s beach: ${name}`,
    body: 'Ten scoops, and the tide’s coming in.',
  }))
}
