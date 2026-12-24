import type { NotificationPlan } from '@ld/native/notification-plan'
import type { Save, Wedding } from '@ld/not-next-to-keith-core'
import { nameOf } from '@ld/not-next-to-keith-core'

/** Which alert it is. There is only one kind. */
export const REMINDER = 'todays-wedding'

export interface ReminderDay { wedding: Pick<Wedding, 'id' | 'couple'>, at: number }

/** "Chloe and Marcus are waiting. So is Keith." */
export function reminderWords([one, other]: Wedding['couple']): string {
  return `${nameOf(one)} and ${nameOf(other)} are waiting. So is Keith.`
}

/**
 * One reminder a day for the days ahead. None when the reminder is off, none for a time that has gone, and none for a
 * day whose wedding is already done.
 */
export function planReminders(save: Save, days: readonly ReminderDay[], now: number): NotificationPlan[] {
  if (!save.settings.reminder.on)
    return []
  return days
    .filter(({ wedding, at }) => at > now && save.solved[wedding.id] === undefined)
    .map(({ wedding, at }, index) => ({
      id: index + 1,
      type: REMINDER,
      at,
      title: 'Not Next to Keith',
      body: reminderWords(wedding.couple),
    }))
}
