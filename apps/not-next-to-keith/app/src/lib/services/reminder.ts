import type { ReminderDay } from './reminder-plan'
import { isNativePlatform } from '@ld/native'
import { addDays } from '@ld/utils/date/local-time'
import { isMockBuild } from '../build'
import { momentOn, phoneNow, today } from '../clock'
import { changeSettings, game } from '../save/game'
import { findWedding } from '../weddings'
import { planReminders } from './reminder-plan'

/** How many days are set up in advance. Opening the game sets up the next lot, so it stops by itself if they stop. */
const DAYS_AHEAD = 14

/** Reminders are the phone's own alerts, so the web has none. */
export function canRemind(): boolean {
  return isNativePlatform() || isMockBuild
}

async function daysAhead(at: number): Promise<ReminderDay[]> {
  const days: ReminderDay[] = []
  for (let ahead = 0; ahead < DAYS_AHEAD; ahead++) {
    const day = addDays(today(), ahead)
    const wedding = await findWedding(day)
    if (wedding)
      days.push({ wedding, at: momentOn(day, at) })
  }
  return days
}

/** Sets the phone's alerts from the save. Safe to call at any time: it replaces whatever was set before. */
export async function setReminders() {
  if (!isNativePlatform())
    return
  const { save } = game.getView()
  const { rescheduleLocalNotifications } = await import('@ld/native/notifications')
  const plans = planReminders(save, await daysAhead(save.settings.reminder.at), phoneNow())
  // Quiet hours are off because the player picked the time themselves.
  await rescheduleLocalNotifications(plans, { quietHours: [0, 0], maxPerDay: 1 })
}

/** Turns the reminder on, asking the phone first. False when the phone says no. */
export async function turnReminderOn(at: number): Promise<boolean> {
  if (isNativePlatform()) {
    const { requestNotificationPermission } = await import('@ld/native/notifications')
    if (await requestNotificationPermission() !== 'granted')
      return false
  }
  changeSettings({ reminder: { on: true, at } })
  await setReminders()
  return true
}

export async function turnReminderOff(at: number) {
  changeSettings({ reminder: { on: false, at } })
  await setReminders()
}
