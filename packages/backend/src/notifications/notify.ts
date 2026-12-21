import type { Payload, PayloadRequest, TypedUser } from 'payload'
import type { FcmSender, PushSummary } from '../push'
import { zonedDayKey } from '@ld/utils/date/local-time'
import { canSendNow } from '@ld/utils/notifications/policy'
import { createLocalReq } from 'payload'
import { serverNow } from '../clock'
import { asSlug, toPayloadId } from '../loose'
import { getDefaultPushSender, sendPushToUser } from '../push'
import { lockName, withTransaction } from '../transactions'
import { NOTIFICATION_LOG_SLUG } from './collections'
import { loadPrefs, notificationSettings } from './prefs'

type Id = number | string

export interface NotifyMessage {
  /** One of the app's `notifications.types`. The person can switch each type off. */
  type: string
  /**
   * Once-only key: a second message with the same key to the same person is never sent, e.g.
   * `daily-quiz:2026-12-02` or `league-joined:42:17`.
   */
  key: string
  title: string
  body: string
  /** Where tapping it opens the app, e.g. `/leagues/12`. */
  path?: string
}

export interface NotifyUserOptions extends NotifyMessage {
  userId: Id
  /** The server's clock (`serverNow(req)`): quiet hours and the daily cap are judged at this moment. */
  now: number
  /** Tests: send through this instead of Firebase. `null`: as if push were not set up. */
  sender?: FcmSender | null
}

export type NotifyOutcome = 'sent' | 'disabled' | 'quiet' | 'cap' | 'duplicate' | 'not-configured'

export interface NotifyResult {
  outcome: NotifyOutcome
  /** The recipient's local day the message counts towards (when it got as far as the checks). */
  dayKey?: string
  /** What Firebase said, when it was sent. */
  push?: PushSummary
}

const isUniqueViolation = (error: unknown) => /unique|duplicate key/i.test(error instanceof Error ? `${error.message} ${String((error as { cause?: unknown }).cause ?? '')}` : String(error))

async function keyLogged(payload: Payload, owner: Id, key: string, req?: PayloadRequest) {
  const found = await payload.count({ collection: asSlug(NOTIFICATION_LOG_SLUG), where: { and: [{ owner: { equals: owner } }, { key: { equals: key } }] }, overrideAccess: true, req })
  return found.totalDocs > 0
}

/**
 * Sends one person a push, if they would want it now: the type is on, it is not their quiet hours (in their time
 * zone), they have had fewer than the app's `maxPerDay` today (types in `uncappedTypes` skip this and do not count
 * towards it), and nothing with this `key` was sent before. `push.sent` says whether a phone took it: `sent` with
 * `push.sent` 0 means they have no phone registered. The
 * decision and its log row are made in a transaction of their own, one at a time per person, and the push goes after
 * it commits. Never throws for a push that fails; it does throw for a type the app did not declare (a bug).
 *
 * It does not join the caller's transaction: a notification must never fail or roll back an action. Call it after
 * the action's work is done.
 */
export async function notifyUser(payload: Payload, options: NotifyUserOptions): Promise<NotifyResult> {
  const settings = notificationSettings(payload)
  if (!settings)
    return { outcome: 'not-configured' }
  if (!settings.types.includes(options.type))
    throw new Error(`Unknown notification type "${options.type}". Add it to createAppBackend({ notifications: { types } }).`)
  const sender = options.sender === undefined ? getDefaultPushSender() : options.sender
  if (!sender)
    return { outcome: 'not-configured' }

  const owner = toPayloadId(payload, options.userId)
  const key = options.key.slice(0, 200)
  const req = await createLocalReq({}, payload)

  let decided: { outcome: Exclude<NotifyOutcome, 'sent'>, dayKey?: string } | { outcome: 'sent', dayKey: string, logId: Id }
  try {
    decided = await withTransaction(req, async () => {
      await lockName(req, `notify:${owner}`)
      if (await keyLogged(payload, owner, key, req))
        return { outcome: 'duplicate' as const }

      const prefs = await loadPrefs(payload, owner, settings, req)
      const dayKey = zonedDayKey(options.now, prefs.timeZone)
      const uncapped = settings.uncappedTypes.includes(options.type)
      const today = uncapped
        ? { totalDocs: 0 }
        : await payload.count({
            collection: asSlug(NOTIFICATION_LOG_SLUG),
            where: { and: [{ owner: { equals: owner } }, { dayKey: { equals: dayKey } }, ...(settings.uncappedTypes.length ? [{ type: { not_in: settings.uncappedTypes } }] : [])] },
            overrideAccess: true,
            req,
          })
      const decision = canSendNow({
        at: options.now,
        timeZone: prefs.timeZone,
        quietHours: prefs.quietHours,
        maxPerDay: uncapped ? Number.POSITIVE_INFINITY : settings.maxPerDay,
        enabledTypes: settings.types.filter(type => !prefs.disabledTypes.includes(type)),
        type: options.type,
        sentToday: today.totalDocs,
      })
      if (!decision.ok)
        return { outcome: decision.reason, dayKey }

      const log = await payload.create({
        collection: asSlug(NOTIFICATION_LOG_SLUG),
        data: { owner, type: options.type, key, sentAt: new Date(options.now).toISOString(), dayKey, outcome: 'sending' } as never,
        overrideAccess: true,
        req,
      })
      return { outcome: 'sent' as const, dayKey, logId: (log as unknown as { id: Id }).id }
    })
  }
  catch (error) {
    // Another server logged the same key a moment before: the unique index stopped this one.
    if (isUniqueViolation(error) || await keyLogged(payload, owner, key).catch(() => false))
      return { outcome: 'duplicate' }
    throw error
  }

  if (decided.outcome !== 'sent')
    return decided

  let push: PushSummary
  try {
    push = await sendPushToUser(payload, owner, { title: options.title, body: options.body, ...(options.path ? { data: { path: options.path } } : {}) }, { sender })
  }
  catch {
    push = { configured: true, sent: 0, removed: 0, failed: 1 }
  }
  const outcome = push.sent > 0 ? 'sent' : push.failed > 0 ? 'failed' : 'no-device'
  await payload.update({ collection: asSlug(NOTIFICATION_LOG_SLUG), id: decided.logId, data: { outcome } as never, overrideAccess: true }).catch(() => undefined)
  return { outcome: 'sent', dayKey: decided.dayKey, push }
}

/** Who is acting, for `notifyUsers`: an action's context or anything with the Local API and, optionally, a request. */
export interface NotifyContext {
  payload: Payload
  req?: PayloadRequest
  user?: Pick<TypedUser, 'id'> | null
}

export interface NotifyUsersOptions {
  /** Left out. Default: the signed-in caller (`ctx.user`), who does not need telling what they just did. `null`: nobody. */
  skip?: Id | null
  /** Default: `serverNow(ctx.req)`, or the time now without a request. */
  now?: number
  sender?: FcmSender | null
}

/**
 * Tells several people something (a league's members that someone joined): each person once, never the caller
 * unless `skip: null`, and each message built per person (return null to leave someone out). A notification that
 * cannot be sent never fails the caller: errors become no result for that person.
 */
export async function notifyUsers(
  ctx: NotifyContext,
  userIds: ReadonlyArray<Id>,
  perUser: (userId: Id) => NotifyMessage | null,
  options: NotifyUsersOptions = {},
): Promise<Map<string, NotifyResult>> {
  const skip = options.skip === undefined ? ctx.user?.id : options.skip
  const now = options.now ?? (ctx.req ? serverNow(ctx.req) : Date.now())
  const results = new Map<string, NotifyResult>()
  for (const id of new Set(userIds.map(String))) {
    if (skip !== null && skip !== undefined && id === String(skip))
      continue
    const userId = toPayloadId(ctx.payload, id)
    const message = perUser(userId)
    if (!message)
      continue
    try {
      results.set(id, await notifyUser(ctx.payload, { ...message, userId, now, ...(options.sender !== undefined ? { sender: options.sender } : {}) }))
    }
    catch {
      // A notification is a courtesy: the data is the truth, and the app shows it on the next look.
    }
  }
  return results
}
