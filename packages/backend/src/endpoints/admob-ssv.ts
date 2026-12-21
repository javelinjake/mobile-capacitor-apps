import type { Endpoint, Payload, PayloadRequest, TypedUser } from 'payload'
import { Buffer } from 'node:buffer'
import { verify } from 'node:crypto'
import { isPayloadId, toPayloadId } from '../loose'
import { withTransaction } from '../transactions'

/** Google's public keys for rewarded-ad callbacks. They rotate, so they are fetched and kept for a day. */
export const ADMOB_VERIFIER_KEYS_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json'
const KEYS_FOR_MS = 24 * 60 * 60 * 1000
/**
 * The callback is public, so anyone can send one with a made-up key id. Asking Google for its keys again on each of
 * those would let a stranger make this server fetch as often as they like, so a key id it does not know triggers a
 * fresh fetch at most this often.
 */
const REFETCH_AT_MOST_EVERY_MS = 5 * 60 * 1000

/** One verified callback: Google saw the ad watched to the end. */
export interface AdRewardCallback {
  transactionId: string
  /** What the app set as the ad's user id when it loaded the ad. Not proof of anything by itself. */
  userId: string
  /** What the app set as the ad's custom data: the app's own signed note of what the ad is for. */
  customData: string
  adUnit: string
  rewardItem: string
  rewardAmount: number
}

export interface AdRewardContext extends AdRewardCallback {
  payload: Payload
  /** Pass to every Local API call so the app's grant shares the callback's transaction. */
  req: PayloadRequest
  /** The user named by `userId`, when there is one. */
  user: TypedUser
}

export interface AdRewardOptions {
  /**
   * Pays the reward. Runs once per ad view, inside the transaction. Returns `applied`, or why it did not pay (a capped
   * or stale reward): that is recorded, and the callback still answers 200 so Google does not retry it.
   */
  onReward?: (context: AdRewardContext) => Promise<string> | string
  /** Public keys by key id (PEM). Tests pass their own (`ADMOB_SSV_TEST_KEYS`); otherwise they come from Google. */
  keys?: Record<string, string>
  /**
   * The app's own rewarded ad units (`ADMOB_AD_UNITS`). Google signs callbacks for every publisher, so anyone could
   * point an ad unit of their own at this address, watch its test ads, and be paid here. A callback from any other unit
   * is recorded as `bad-unit` and pays nothing. Either the full id (`ca-app-pub-…/123`) or the number after the slash,
   * which is what the callback carries. Empty or unset: every unit is accepted (development and tests only; the backend
   * refuses to start in production without it when ads are on).
   */
  adUnits?: readonly string[]
}

/** The number Google puts in a callback's `ad_unit`: the part of a full ad unit id after its slash. */
export const adUnitNumber = (id: string) => id.trim().split('/').at(-1) ?? ''

/**
 * Checks a callback's signature. Google signs the query string up to `&signature=` with ECDSA over SHA-256 and sends
 * the signature (web-safe base64, DER) and the key's id as the last two parameters. Returns the callback, or null
 * when it is not genuinely from Google.
 */
export function verifyAdMobCallback(rawQuery: string, keys: Record<string, string>): AdRewardCallback | null {
  const at = rawQuery.indexOf('&signature=')
  if (at < 0)
    return null
  const message = rawQuery.slice(0, at)
  const tail = new URLSearchParams(rawQuery.slice(at + 1))
  // What the callback says is read only from the part that was signed: a parameter added after the signature (a second
  // `user_id`, say) must not count.
  const params = new URLSearchParams(message)
  const signature = tail.get('signature')
  const key = keys[tail.get('key_id') ?? '']
  if (!signature || !key)
    return null
  let genuine = false
  try {
    genuine = verify('sha256', Buffer.from(message), { key, dsaEncoding: 'der' }, Buffer.from(signature.replace(/-/g, '+').replace(/_/g, '/'), 'base64'))
  }
  catch {
    return null
  }
  const transactionId = params.get('transaction_id')
  if (!genuine || !transactionId)
    return null
  return {
    transactionId,
    userId: params.get('user_id') ?? '',
    customData: params.get('custom_data') ?? '',
    adUnit: params.get('ad_unit') ?? '',
    rewardItem: params.get('reward_item') ?? '',
    rewardAmount: Number(params.get('reward_amount') ?? 0),
  }
}

let cached: { at: number, keys: Record<string, string> } | undefined

/** The key id a callback names, from the end of its query. */
const keyIdOf = (rawQuery: string) => new URLSearchParams(rawQuery.slice(Math.max(0, rawQuery.indexOf('&signature=') + 1))).get('key_id') ?? ''

/** Whether a callback that failed with the kept keys is worth one fresh fetch: its key is new, and none was fetched lately. */
const worthRefetching = (rawQuery: string) => !!cached && !(keyIdOf(rawQuery) in cached.keys) && Date.now() - cached.at >= REFETCH_AT_MOST_EVERY_MS

async function googleKeys(refresh: boolean): Promise<Record<string, string>> {
  if (cached && !refresh && Date.now() - cached.at < KEYS_FOR_MS)
    return cached.keys
  const response = await fetch(ADMOB_VERIFIER_KEYS_URL)
  if (!response.ok)
    throw new Error(`AdMob verifier keys: ${response.status}`)
  const body = await response.json() as { keys?: Array<{ keyId: number | string, pem: string }> }
  const keys = Object.fromEntries((body.keys ?? []).map(entry => [String(entry.keyId), entry.pem]))
  cached = { at: Date.now(), keys }
  return keys
}

/**
 * `GET /api/ads/admob-ssv`: AdMob's server-side verification callback for rewarded ads. Public, because Google calls
 * it, so it trusts only Google's signature. Each ad view is applied exactly once (by its transaction id) and
 * atomically: the record and the app's grant commit together or not at all. A genuine callback for no known user (the
 * test call from the AdMob console) is recorded and answered 200.
 */
export function createAdMobSsvEndpoint(options: AdRewardOptions): Endpoint {
  return {
    path: '/ads/admob-ssv',
    method: 'get',
    handler: async (req) => {
      const rawQuery = new URL(req.url ?? '', 'http://local').search.replace(/^\?/, '')
      let keys = options.keys ?? await googleKeys(false)
      let callback = verifyAdMobCallback(rawQuery, keys)
      // A key Google has just rotated in: fetch the list again, once, and not more often than every few minutes.
      if (!callback && !options.keys && worthRefetching(rawQuery)) {
        keys = await googleKeys(true)
        callback = verifyAdMobCallback(rawQuery, keys)
      }
      if (!callback)
        return Response.json({ errors: [{ message: 'Not a genuine AdMob callback.' }] }, { status: 403 })
      const units = (options.adUnits ?? []).map(adUnitNumber).filter(Boolean)
      const ours = units.length === 0 || units.includes(adUnitNumber(callback.adUnit))

      const payload = req.payload
      const seen = await payload.count({ collection: 'ad-reward-events', where: { transactionId: { equals: callback.transactionId } }, overrideAccess: true })
      if (seen.totalDocs > 0)
        return Response.json({ ok: true, duplicate: true })

      // Only a missing user is `no-user` (`disableErrors` answers null for that alone). Any other database error
      // fails the callback with a 5xx, so AdMob sends it again rather than the reward being recorded as unpaid.
      const user = isPayloadId(payload, callback.userId)
        ? await payload.findByID({ collection: 'users', id: toPayloadId(payload, callback.userId), depth: 0, overrideAccess: true, disableErrors: true })
        : null

      let result = ours ? 'no-user' : 'bad-unit'
      await withTransaction(req, async () => {
        if (ours && user && options.onReward)
          result = await options.onReward({ ...callback, payload, req, user: user as TypedUser })
        await payload.create({
          collection: 'ad-reward-events',
          overrideAccess: true,
          req,
          data: { transactionId: callback.transactionId, userId: callback.userId, customData: callback.customData, adUnit: callback.adUnit, result },
        })
      })
      return Response.json({ ok: true, result })
    },
  }
}
