import { zonedMinutes } from '../date/local-time'

// The notification policy, with no Capacitor or server in it so it can be tested and shared: the phone uses
// `planNotifications` for the alerts it schedules itself, the server uses `canSendNow` before each push. Both keep
// the same promises: nothing the person switched off, nothing in quiet hours, and no more than `maxPerDay` a day.

/** A local time of day, 'HH:MM' on a 24-hour clock. */
export type ClockTime = `${number}:${number}` | string

/**
 * Local quiet hours, `[from, to)`. Either whole hours (`[22, 8]` is 22:00 until 08:00) or to the minute
 * (`{ start: '22:30', end: '07:15' }`). Equal ends mean no quiet hours.
 */
export type QuietHours = [number, number] | { start: ClockTime, end: ClockTime }

export interface NotificationPlan {
  /** Stable id for this alert, so rescheduling replaces it instead of stacking a second one. */
  id: number
  /** Which switch in Settings controls it, e.g. `shelf-full`. */
  type: string
  /** When to show it, as epoch milliseconds. */
  at: number
  title: string
  body: string
  /** How much it matters when a day has more than `maxPerDay`: higher is kept first. Equal ones keep the earliest. Default 0. */
  priority?: number
}

export interface NotificationPolicy {
  /** Local quiet hours. `[22, 8]` (the default) means 22:00 until 08:00. */
  quietHours?: QuietHours
  /** Most alerts on one local calendar day. */
  maxPerDay?: number
  /** Types the person has left on. Anything else is dropped. Omit to allow every type. */
  enabledTypes?: readonly string[]
  now?: number
}

export const DEFAULT_QUIET_HOURS: [number, number] = [22, 8]
export const DEFAULT_MAX_PER_DAY = 3

/** Minutes after midnight of an 'HH:MM' time (00:00 to 23:59), or null when it is not one. */
export function parseClockTime(value: unknown): number | null {
  if (typeof value !== 'string')
    return null
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

/** Whether a value is an 'HH:MM' time of day. */
export function isClockTime(value: unknown): value is string {
  return parseClockTime(value) !== null
}

/** Quiet hours as minutes after midnight, `[from, to)`. Throws on a malformed 'HH:MM'. */
export function quietWindow(quiet: QuietHours): [number, number] {
  if (Array.isArray(quiet))
    return [quiet[0] * 60, quiet[1] * 60]
  const from = parseClockTime(quiet.start)
  const to = parseClockTime(quiet.end)
  if (from === null || to === null)
    throw new RangeError(`Quiet hours must be HH:MM: ${quiet.start}-${quiet.end}`)
  return [from, to]
}

/** Whether a local time of day (minutes after midnight) falls in quiet hours. */
export function isQuietAt(minutes: number, quiet: QuietHours): boolean {
  const [from, to] = quietWindow(quiet)
  return from === to ? false : from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to
}

function deviceMinutes(at: number) {
  const date = new Date(at)
  return date.getHours() * 60 + date.getMinutes()
}

/** The first moment at or after `at` (device local time) outside quiet hours: the morning the quiet window ends. */
function endOfQuietHours(at: number, quiet: QuietHours) {
  const [from, to] = quietWindow(quiet)
  const date = new Date(at)
  // After the evening start (say 22:00-23:59) the window ends tomorrow morning. In the early hours it ends today.
  const eveningPart = from > to && deviceMinutes(at) >= from
  const morning = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (eveningPart ? 1 : 0), Math.floor(to / 60), to % 60, 0, 0)
  return morning.getTime()
}

function deviceDayKey(at: number) {
  const date = new Date(at)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

/**
 * Decides which of the alerts an app would like to schedule on the device are actually sent, in the device's local
 * time: nothing in the past, nothing switched off, nothing in quiet hours (moved to the morning instead), and no more
 * than `maxPerDay` on any one day: the most important that day (`priority`), the earliest among equals.
 */
export function planNotifications(plans: readonly NotificationPlan[], policy: NotificationPolicy = {}): NotificationPlan[] {
  const quiet = policy.quietHours ?? DEFAULT_QUIET_HOURS
  const maxPerDay = policy.maxPerDay ?? DEFAULT_MAX_PER_DAY
  const now = policy.now ?? Date.now()
  const enabled = policy.enabledTypes ? new Set(policy.enabledTypes) : undefined

  const moved = plans
    .filter(plan => plan.at > now && (!enabled || enabled.has(plan.type)))
    .map(plan => (isQuietAt(deviceMinutes(plan.at), quiet) ? { ...plan, at: endOfQuietHours(plan.at, quiet) } : plan))
    .sort((a, b) => a.at - b.at)

  const byDay = new Map<string, NotificationPlan[]>()
  for (const plan of moved) {
    const key = deviceDayKey(plan.at)
    byDay.set(key, [...(byDay.get(key) ?? []), plan])
  }
  const kept = new Set<NotificationPlan>()
  for (const day of byDay.values()) {
    const ranked = [...day].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.at - b.at)
    ranked.slice(0, maxPerDay).forEach(plan => kept.add(plan))
  }
  return moved.filter(plan => kept.has(plan))
}

export interface SendCheck {
  /** The moment of sending, epoch milliseconds (the server's clock). */
  at: number
  /** The recipient's IANA time zone. An unknown zone is read as UTC. */
  timeZone: string
  /** The recipient's quiet hours; `null` for none. Default `[22, 8]`. */
  quietHours?: QuietHours | null
  /** Most a day in the recipient's zone. Default 3. */
  maxPerDay?: number
  /** Types the recipient has left on. Omit to allow every type. */
  enabledTypes?: readonly string[]
  /** The type of this message. */
  type: string
  /** How many the recipient has already been sent today, in their zone. */
  sentToday: number
}

export type SendDecision = { ok: true } | { ok: false, reason: 'disabled' | 'quiet' | 'cap' }

/**
 * Whether a server push may go now: the type is switched on, it is not quiet hours where the recipient is, and they
 * have had fewer than `maxPerDay` today. A message refused for quiet hours is dropped, not delayed: a server sends
 * what is true now, and the app shows it on the next look.
 */
export function canSendNow(check: SendCheck): SendDecision {
  if (check.enabledTypes && !check.enabledTypes.includes(check.type))
    return { ok: false, reason: 'disabled' }
  const quiet = check.quietHours === undefined ? DEFAULT_QUIET_HOURS : check.quietHours
  if (quiet && isQuietAt(zonedMinutes(check.at, check.timeZone), quiet))
    return { ok: false, reason: 'quiet' }
  if (check.sentToday >= (check.maxPerDay ?? DEFAULT_MAX_PER_DAY))
    return { ok: false, reason: 'cap' }
  return { ok: true }
}
