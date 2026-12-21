import type { NotificationPlan, NotificationPolicy } from './notification-plan'
import { LocalNotifications } from '@capacitor/local-notifications'
import { planNotifications } from './notification-plan'
import { isNativePlatform } from './platform'

export type { NotificationPlan, NotificationPolicy } from './notification-plan'
export { DEFAULT_MAX_PER_DAY, DEFAULT_QUIET_HOURS, planNotifications } from './notification-plan'

export type NotificationPermission = 'granted' | 'denied' | 'prompt'

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (!isNativePlatform())
    return 'denied'
  const { display } = await LocalNotifications.checkPermissions()
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt'
}

/** Ask at a moment that makes sense (after the first rip, not at launch), not on first open. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNativePlatform())
    return 'denied'
  const { display } = await LocalNotifications.requestPermissions()
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt'
}

/**
 * Calls `listener` with an alert's `type` when the person taps it, so the app can open the screen it is about. Returns
 * the clean-up. Nothing happens on the web.
 */
export function onNotificationTap(listener: (type: string) => void): () => void {
  if (!isNativePlatform())
    return () => {}
  const handle = LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const type = (action.notification.extra as { type?: unknown } | undefined)?.type
    if (typeof type === 'string')
      listener(type)
  })
  return () => {
    void handle.then(listening => listening.remove())
  }
}

export async function cancelLocalNotifications() {
  if (!isNativePlatform())
    return
  const { notifications } = await LocalNotifications.getPending()
  if (notifications.length > 0)
    await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) })
}

/**
 * Replaces every pending alert with the ones `policy` allows. Call it when the app goes to the background and again
 * after each sync on resume: the state in the app is the source of truth, so the schedule is always rebuilt from it.
 * Returns what was scheduled.
 */
export async function rescheduleLocalNotifications(plans: readonly NotificationPlan[], policy: NotificationPolicy = {}) {
  if (!isNativePlatform())
    return []

  await cancelLocalNotifications()
  if (await getNotificationPermission() !== 'granted')
    return []

  const allowed = planNotifications(plans, policy)
  if (allowed.length > 0) {
    await LocalNotifications.schedule({
      notifications: allowed.map(plan => ({
        id: plan.id,
        title: plan.title,
        body: plan.body,
        schedule: { at: new Date(plan.at), allowWhileIdle: true },
        // Inexact on purpose. The plugin's default (exact) needs Android's exact-alarm permission, which Google Play
        // only allows alarm and calendar apps to ship with, and it opens the phone's "Alarms & reminders" settings
        // when that has not been granted. A game's alert can be a few minutes late.
        isExactNotification: false,
        extra: { type: plan.type },
      })),
    })
  }
  return allowed
}
