import type { ReminderKind, Starter } from '@ld/mother-dough-core'
import type { NotificationPlan } from '@ld/native/notifications'
import { isStillTrue, QUIET_HOURS, REMINDERS, remindersFor } from '@ld/mother-dough-core'
import { isNativePlatform } from '@ld/native'
import { getNotificationPermission, planNotifications, requestNotificationPermission, rescheduleLocalNotifications } from '@ld/native/notifications'
import { isMockBuild } from '@/lib/build'
import { timeNow } from '@/lib/clock'
import { changeSettings, game, readSave } from '@/lib/save/game'

const WORDS: Record<ReminderKind, (name: string) => { title: string, body: string }> = {
  doubled: name => ({ title: `${name}’s doubled`, body: 'Bake with him or give half away. No harm done if you’re busy.' }),
  hungry: name => ({ title: `${name}’s peckish`, body: 'A spoon of flour whenever you’re passing.' }),
}
const POLICY = { quietHours: QUIET_HOURS, maxPerDay: REMINDERS.length }

/** A browser can't remind anybody once it is closed, so it isn't offered there. */
export const canRemind = isNativePlatform() || isMockBuild

/**
 * What to put in the phone's diary: at most two, and never at night. One due at night waits for the morning, and is
 * left out if it won't be true by then: nobody needs waking to hear that he had doubled.
 */
export function planReminders(starter: Starter, now: number): NotificationPlan[] {
  const plans = remindersFor(starter, now).map(({ kind, at }) => ({ id: REMINDERS.indexOf(kind) + 1, type: kind, at, ...WORDS[kind](starter.name) }))
  return planNotifications(plans, { ...POLICY, now }).filter(({ type, at }) => isStillTrue({ kind: type as ReminderKind, at }, starter, at))
}

let planned: Promise<unknown> = Promise.resolve()

function plan() {
  const { starter, settings } = readSave()
  const plans = starter && settings.reminders === 'on' ? planReminders(starter, timeNow()) : []
  // One after another, so an old plan never lands on top of a new one.
  planned = planned.then(() => rescheduleLocalNotifications(plans, POLICY)).catch(() => undefined)
}

/** Starts keeping the reminders right. The jar decides them, so they are worked out again each time it changes. */
export function watchReminders() {
  let { starter, settings } = readSave()
  plan()
  game.subscribe(() => {
    const save = readSave()
    if (save.starter === starter && save.settings.reminders === settings.reminders)
      return
    starter = save.starter
    settings = save.settings
    plan()
  })
}

/** Asks the phone, and says whether it said yes. */
export async function turnRemindersOn(): Promise<boolean> {
  const isAllowed = isNativePlatform() ? await requestNotificationPermission() === 'granted' : isMockBuild
  changeSettings({ reminders: isAllowed ? 'on' : 'off' })
  return isAllowed
}

export const turnRemindersOff = () => changeSettings({ reminders: 'off' })

/** Somebody who has turned them off in the phone's own settings sees them off in the game's too. */
export async function checkReminders() {
  if (isNativePlatform() && readSave().settings.reminders === 'on' && await getNotificationPermission() === 'denied')
    turnRemindersOff()
}
