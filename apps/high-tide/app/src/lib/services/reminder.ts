import { dailyFor, dailyRecordOf } from '@ld/high-tide-core'
import { isNativePlatform } from '@ld/native'
import { addDays } from '@ld/utils/date/local-time'
import { isMockBuild } from '@/lib/build'
import { momentOn, phoneNow, today } from '@/lib/clock'
import { changeSettings, game } from '@/lib/save/game'
import { planReminders } from './reminder-plan'

/** Eight in the morning, in minutes past midnight. */
const AT = 8 * 60
/** How many days are set up in advance. Opening the game sets up the next lot, so it stops by itself if they stop. */
const DAYS_AHEAD = 14

/** Reminders are the phone's own alerts, so the web has none. */
export const canRemind = () => isNativePlatform() || isMockBuild

/** Sets the phone's alerts from the save. Safe to call at any time: it replaces whatever was set before. */
export async function setReminders() {
  if (!isNativePlatform())
    return
  const { save } = game.getView()
  const { rescheduleLocalNotifications } = await import('@ld/native/notifications')
  const days = Array.from({ length: save.settings.remind ? DAYS_AHEAD : 0 }, (_, ahead) => addDays(today(), ahead)).map(date => ({
    name: dailyFor(date)?.name ?? '',
    at: momentOn(date, AT),
    hasPlayed: dailyRecordOf(save, date).tides > 0,
  }))
  // Quiet hours are off because the player picked this themselves.
  await rescheduleLocalNotifications(planReminders(days, phoneNow()), { quietHours: [0, 0], maxPerDay: 1 })
}

/** Turns it on, asking the phone first. False when the phone says no. */
export async function turnReminderOn(): Promise<boolean> {
  if (isNativePlatform()) {
    const { requestNotificationPermission } = await import('@ld/native/notifications')
    if (await requestNotificationPermission() !== 'granted')
      return false
  }
  changeSettings({ remind: true })
  await setReminders()
  return true
}

export async function turnReminderOff() {
  changeSettings({ remind: false })
  await setReminders()
}
