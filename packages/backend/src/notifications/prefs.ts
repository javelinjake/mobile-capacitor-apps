import type { Payload, PayloadRequest } from 'payload'
import { isValidTimeZone } from '@ld/utils/date/local-time'
import { DEFAULT_MAX_PER_DAY, isClockTime } from '@ld/utils/notifications/policy'
import { APIError } from 'payload'
import { asSlug } from '../loose'
import { NOTIFICATION_PREFS_SLUG } from './collections'

type Id = number | string

export interface QuietHoursSetting { start: string, end: string }

/** `createAppBackend({ notifications })`: turns on server notifications for an app. */
export interface NotificationsOptions {
  /** Every type the app sends, e.g. `['daily-quiz', 'league-joined']`. Each gets a switch in Settings. */
  types: readonly string[]
  /** Most server notifications a person gets in one local day. Default 3. */
  maxPerDay?: number
  /**
   * Types outside the daily cap: they neither count towards it nor are stopped by it, e.g. a nudge one person sends
   * another on purpose. Their switch and quiet hours still apply. Default none.
   */
  uncappedTypes?: readonly string[]
  /** Quiet hours for anyone who has not chosen. Default 22:00 to 08:00; `null` for none. */
  defaultQuietHours?: QuietHoursSetting | null
  /** The zone for anyone who has not set one. Default `Europe/London`. */
  defaultTimeZone?: string
}

/** The options with their defaults, as the backend keeps them (`payload.config.custom.notifications`). */
export interface NotificationSettings {
  types: string[]
  maxPerDay: number
  uncappedTypes: string[]
  defaultQuietHours: QuietHoursSetting | null
  defaultTimeZone: string
}

/** What `/actions/notifications/prefs` and `/update` answer. The api client's `NotificationPrefs` matches it. */
export interface NotificationPrefs {
  /** Every type the app sends. */
  types: string[]
  /** The ones this person switched off. */
  disabledTypes: string[]
  quietHours: QuietHoursSetting | null
  timeZone: string
  maxPerDay: number
}

export interface NotificationPrefsPatch {
  disabledTypes?: string[]
  quietHours?: QuietHoursSetting | null
  timeZone?: string
}

export function resolveNotificationSettings(options: NotificationsOptions): NotificationSettings {
  const types = [...new Set(options.types)]
  if (types.length === 0 || types.some(type => typeof type !== 'string' || !/^[a-z0-9][\w-]{0,99}$/i.test(type)))
    throw new Error('notifications.types must list at least one type: letters, digits, - and _ (up to 100 characters).')
  const quiet = options.defaultQuietHours === undefined ? { start: '22:00', end: '08:00' } : options.defaultQuietHours
  if (quiet && (!isClockTime(quiet.start) || !isClockTime(quiet.end)))
    throw new Error('notifications.defaultQuietHours must be HH:MM times.')
  const defaultTimeZone = options.defaultTimeZone ?? 'Europe/London'
  if (!isValidTimeZone(defaultTimeZone))
    throw new Error(`notifications.defaultTimeZone is not a time zone: ${defaultTimeZone}`)
  const maxPerDay = options.maxPerDay ?? DEFAULT_MAX_PER_DAY
  if (!Number.isInteger(maxPerDay) || maxPerDay < 0)
    throw new Error('notifications.maxPerDay must be a whole number.')
  const uncappedTypes = [...new Set(options.uncappedTypes ?? [])]
  const unknown = uncappedTypes.filter(type => !types.includes(type))
  if (unknown.length > 0)
    throw new Error(`notifications.uncappedTypes are not in notifications.types: ${unknown.join(', ')}`)
  return { types, maxPerDay, uncappedTypes, defaultQuietHours: quiet, defaultTimeZone }
}

/** The app's notification settings, or undefined when it did not turn server notifications on. */
export function notificationSettings(payload: Payload): NotificationSettings | undefined {
  return (payload.config.custom as { notifications?: NotificationSettings } | undefined)?.notifications
}

interface PrefsRow {
  id: Id
  disabledTypes?: unknown
  quietStart?: string | null
  quietEnd?: string | null
  timeZone?: string | null
}

export async function findPrefsRow(payload: Payload, userId: Id, req?: PayloadRequest): Promise<PrefsRow | undefined> {
  const found = await payload.find({ collection: asSlug(NOTIFICATION_PREFS_SLUG), where: { owner: { equals: userId } }, limit: 1, depth: 0, overrideAccess: true, req })
  return found.docs[0] as unknown as PrefsRow | undefined
}

/** A person's preferences with the defaults filled in. Types the app no longer sends are left out. */
export function prefsFrom(row: PrefsRow | undefined, settings: NotificationSettings): NotificationPrefs {
  const known = new Set(settings.types)
  const disabled = Array.isArray(row?.disabledTypes) ? row.disabledTypes.filter((type): type is string => typeof type === 'string' && known.has(type)) : []
  const quietHours = !row
    ? settings.defaultQuietHours
    : isClockTime(row.quietStart) && isClockTime(row.quietEnd) ? { start: row.quietStart, end: row.quietEnd } : null
  const timeZone = row?.timeZone && isValidTimeZone(row.timeZone) ? row.timeZone : settings.defaultTimeZone
  return { types: [...settings.types], disabledTypes: [...new Set(disabled)], quietHours, timeZone, maxPerDay: settings.maxPerDay }
}

export async function loadPrefs(payload: Payload, userId: Id, settings: NotificationSettings, req?: PayloadRequest): Promise<NotificationPrefs> {
  return prefsFrom(await findPrefsRow(payload, userId, req), settings)
}

const refuse = (message: string) => new APIError(message, 400, undefined, true)

/** Checks an update from the app. Throws a 400 the app can show for anything malformed. */
export function readPrefsPatch(body: Record<string, unknown>, settings: NotificationSettings): NotificationPrefsPatch {
  const patch: NotificationPrefsPatch = {}
  if (body.disabledTypes !== undefined) {
    const list = body.disabledTypes
    if (!Array.isArray(list) || list.length > 100 || list.some(type => typeof type !== 'string' || !settings.types.includes(type)))
      throw refuse(`disabledTypes must list types this app sends: ${settings.types.join(', ')}.`)
    patch.disabledTypes = [...new Set(list as string[])]
  }
  if (body.quietHours !== undefined) {
    const quiet = body.quietHours
    if (quiet === null) {
      patch.quietHours = null
    }
    else {
      const { start, end } = (quiet && typeof quiet === 'object' ? quiet : {}) as Record<string, unknown>
      if (!isClockTime(start) || !isClockTime(end))
        throw refuse('quietHours must be { start, end } as HH:MM times, or null for none.')
      patch.quietHours = { start, end }
    }
  }
  if (body.timeZone !== undefined) {
    if (!isValidTimeZone(body.timeZone))
      throw refuse('timeZone must be an IANA time zone, such as Europe/London.')
    patch.timeZone = body.timeZone
  }
  return patch
}

/** Applies an update on top of what the person has now (or the defaults), and saves the whole row. */
export async function savePrefs(payload: Payload, userId: Id, patch: NotificationPrefsPatch, settings: NotificationSettings, req?: PayloadRequest): Promise<NotificationPrefs> {
  const row = await findPrefsRow(payload, userId, req)
  const current = prefsFrom(row, settings)
  const next = { ...current, ...patch }
  const data = {
    disabledTypes: next.disabledTypes,
    quietStart: next.quietHours?.start ?? '',
    quietEnd: next.quietHours?.end ?? '',
    timeZone: next.timeZone,
  }
  if (row)
    await payload.update({ collection: asSlug(NOTIFICATION_PREFS_SLUG), id: row.id, data: data as never, overrideAccess: true, req })
  else
    await payload.create({ collection: asSlug(NOTIFICATION_PREFS_SLUG), data: { ...data, owner: userId } as never, overrideAccess: true, req })
  return prefsFrom({ id: row?.id ?? 0, ...data }, settings)
}
