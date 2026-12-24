import type { NotificationPlan } from '@ld/utils/notifications/policy'
import type { Library } from '@/lib/workout/library'
import { isNativePlatform } from '@ld/native'
import { getNotificationPermission, requestNotificationPermission, rescheduleLocalNotifications } from '@ld/native/notifications'
import { alertPlans, ON_SCREEN_MS } from '@/lib/workout/alerts'

export interface AlertPhone {
  /** Replaces every alert waiting on the phone. */
  schedule: (plans: NotificationPlan[]) => Promise<unknown>
  now: () => number
}

/**
 * Keeps the alerts waiting on the phone the same as the ones the library asks for. They are set as soon as a rest
 * starts, not when the phone locks: by then the app may already be asleep. One write at a time, latest wins, so an
 * adjusted rest can never leave the old alert behind it.
 */
export function createAlerts({ schedule, now }: AlertPhone) {
  let wanted: NotificationPlan[] | null = null
  let last: string | null = null
  let writing = false
  let recheck: ReturnType<typeof setTimeout> | undefined

  async function write() {
    if (writing)
      return
    writing = true
    while (wanted) {
      const plans = wanted
      wanted = null
      try {
        await schedule(plans)
      }
      catch {
        // Alerts are an extra. The next change, or coming back to the app, tries again.
        last = null
      }
    }
    writing = false
  }

  function update(library: Library, onScreen: boolean, force = false) {
    clearTimeout(recheck)
    const at = now()
    const plans = alertPlans(library, at, onScreen)
    const soon = plans.filter(p => p.type !== 'reminder').map(p => p.at)
    if (onScreen && soon.length)
      recheck = setTimeout(() => update(library, onScreen), Math.max(0, Math.min(...soon) - ON_SCREEN_MS - at))
    const key = JSON.stringify(plans)
    if (key === last && !force)
      return
    last = key
    wanted = plans
    void write()
  }

  return { update, stop: () => clearTimeout(recheck) }
}

export const phoneAlerts = createAlerts({
  // The person chose the days and the time, and started the rest themselves, so neither quiet hours nor a daily cap applies.
  schedule: plans => rescheduleLocalNotifications(plans, { quietHours: [0, 0], maxPerDay: Number.POSITIVE_INFINITY }),
  now: () => Date.now(),
})

/** Whether this device can show an alert at all. A browser cannot, so nothing there offers one. */
export const canAlert = isNativePlatform

export type AlertPermission = 'granted' | 'denied' | 'prompt'

export async function alertPermission(): Promise<AlertPermission> {
  return getNotificationPermission().catch(() => 'denied')
}

/** Asks the phone, at the moment someone turns an alert on. True when alerts will show. */
export async function askForAlerts(): Promise<boolean> {
  const answer = await alertPermission()
  return answer === 'granted' || (await requestNotificationPermission().catch(() => 'denied')) === 'granted'
}
