import type { NotificationPlan } from '@ld/native/notification-plan'
import type { Queue } from '@ld/the-queue-core'
import { isNativePlatform } from '@ld/native'
import { planNotifications } from '@ld/native/notification-plan'
import { REMINDER, remindersFor, writeReminder } from '@ld/the-queue-core'
import { isTestBuild } from './build'

const POLICY = { maxPerDay: REMINDER.mostADay, quietHours: [REMINDER.quietFrom, REMINDER.quietUntil] as [number, number] }
const dayOf = (at: number) => new Date(at).toDateString()

/**
 * What to remind them of while they're away, from what they'll be able to afford and when. Never at night: those wait for
 * the morning, and two that would come at once are one, about the dearer. `sent` is when they've had reminders lately, so
 * leaving three times in a day doesn't bring six.
 */
export function planReminders(queue: Queue, now: number, sent: readonly number[]): NotificationPlan[] {
  const wanted = remindersFor(queue).map(({ upgrade, after }, index) => ({ id: index + 1, type: 'reminder', at: now + after * 1000, title: 'The Queue', body: writeReminder(upgrade) }))
  const planned = planNotifications(wanted, { ...POLICY, now })
  const apart = planned.filter((plan, index) => planned[index + 1]?.at !== plan.at)
  return apart.filter((plan, index) => {
    const alreadyThatDay = sent.filter(at => dayOf(at) === dayOf(plan.at)).length
    const before = apart.slice(0, index).filter(other => dayOf(other.at) === dayOf(plan.at)).length
    return alreadyThatDay + before < REMINDER.mostADay
  })
}

/** When the reminders set last time were for. Kept here, so it's still known after the app has been closed. */
const KEPT_AS = 'the-queue-reminders'

function readTimes(): number[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEPT_AS) ?? '[]')
    return Array.isArray(kept) ? kept.filter(at => typeof at === 'number') : []
  }
  catch {
    return []
  }
}

/** Sets the reminders as they leave. Every one that hasn't come yet is replaced. */
export async function setReminders(queue: Queue, now: number) {
  if (!isNativePlatform())
    return
  const sent = readTimes().filter(at => at <= now && now - at < 2 * 24 * 60 * 60 * 1000)
  const plans = planReminders(queue, now, sent)
  localStorage.setItem(KEPT_AS, JSON.stringify([...sent, ...plans.map(plan => plan.at)]))
  const { rescheduleLocalNotifications } = await import('@ld/native/notifications')
  await rescheduleLocalNotifications(plans, POLICY)
}

/** They're back, or have switched reminders off, so none of the ones still to come are wanted. */
export async function clearReminders(now: number) {
  if (!isNativePlatform())
    return
  localStorage.setItem(KEPT_AS, JSON.stringify(readTimes().filter(at => at <= now)))
  const { cancelLocalNotifications } = await import('@ld/native/notifications')
  await cancelLocalNotifications()
}

/** Asks the phone whether the game may send reminders. True if it may. */
export async function askToRemind(): Promise<boolean> {
  if (!isNativePlatform())
    return isTestBuild
  const { requestNotificationPermission } = await import('@ld/native/notifications')
  return await requestNotificationPermission() === 'granted'
}
