import type { NotificationPlan } from '@ld/utils/notifications/policy'
import type { Library } from './library'
import { parseClockTime } from '@ld/utils/notifications/policy'
import { nextSetNumber, setCount } from './model'
import { upNext } from './programme'
import { nextUp } from './rounds'
import { timeText } from './set-values'

/** What the phone should show while Gym is not on screen. Rebuilt from the library on every change, never patched. */
export type AlertType = 'rest' | 'timer' | 'reminder'

const REST_ID = 1
const TIMER_ID = 2
const REMINDER_ID = 100
/** Four weeks of reminders. Opening the app writes the next four, so someone who has stopped is not nagged for ever. */
const REMINDER_DAYS = 28
/** An alert due this soon with Gym on screen is dropped: the clock in front of the person has it covered. */
export const ON_SCREEN_MS = 1500
/** A workout left open for this long with nothing logged stops holding the screen on. */
const IDLE_MS = 30 * 60_000

type AlertPlan = NotificationPlan & { type: AlertType }

function clockAlerts({ active, settings }: Library): AlertPlan[] {
  if (!active || !settings.restNotify)
    return []
  const plans: AlertPlan[] = []
  if (active.rest) {
    const up = nextUp(active)
    const body = !up ? 'That was your last planned set.' : up.kind === 'set' ? `Set ${nextSetNumber(up.move)} of ${up.move.exercise.name} is next.` : `${up.move.exercise.name} is next.`
    plans.push({ id: REST_ID, type: 'rest', at: active.rest.deadline, title: 'Rest is over', body })
  }
  const { timer } = active
  const timed = timer && active.moves.find(m => m.pendingSetId === timer.setId)
  if (timer && timed && timer.stoppedAt === null && timer.targetSeconds !== null)
    plans.push({ id: TIMER_ID, type: 'timer', at: timer.startedAt + timer.targetSeconds * 1000, title: `${timeText(timer.targetSeconds)} done`, body: `${timed.exercise.name}. The clock runs on until you stop it.` })
  return plans
}

function reminderAlerts(library: Library, now: number): AlertPlan[] {
  const { on, weekdays, time } = library.settings.reminders
  const minutes = parseClockTime(time)
  if (!on || minutes === null)
    return []
  const today = new Date(now)
  const sameDay = (at: number) => new Date(at).toDateString() === today.toDateString()
  // No reminder on a day that already has a workout in it.
  const trained = library.active !== null || library.history.some(w => sameDay(w.startedAt))
  const programme = library.programmes.find(p => p.id === library.activeProgrammeId)
  const day = programme && upNext(programme)
  return Array.from({ length: REMINDER_DAYS }, (_, ahead) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead, Math.floor(minutes / 60), minutes % 60))
    .map((at, ahead): AlertPlan => ({ id: REMINDER_ID + ahead, type: 'reminder', at: at.getTime(), title: 'Training day', body: day ? `${day.name} is up next.` : 'Ready when you are.' }))
    .filter((plan, ahead) => weekdays.includes(new Date(plan.at).getDay()) && !(ahead === 0 && trained))
}

/** Every alert that should be waiting on the phone at `now`. `onScreen` is whether Gym is in front of the person. */
export function alertPlans(library: Library, now: number, onScreen: boolean): AlertPlan[] {
  const cutoff = now + (onScreen ? ON_SCREEN_MS : 0)
  return [...clockAlerts(library).filter(p => p.at > cutoff), ...reminderAlerts(library, now).filter(p => p.at > now)]
}

/** Whether the switch should hold the screen on now: a workout is under way and something happened in it lately. */
export function holdsScreen({ active, settings }: Library, now: number) {
  if (!settings.keepAwake || !active)
    return false
  const latest = Math.max(active.startedAt, active.rest?.deadline ?? 0, active.timer?.startedAt ?? 0, ...(setCount(active) ? active.moves.flatMap(m => m.sets.map(s => s.loggedAt)) : []))
  return now - latest < IDLE_MS
}
