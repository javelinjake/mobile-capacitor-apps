import type { Effect } from '@ld/roomsnug-core'
import type { BanCheckRequest, BanCheckResponse, EffectRequest, EntitlementsRequest, EntitlementsResponse } from './api-contract'
import { API_PATHS } from './api-contract'
import { SERVER } from './config'

/**
 * The room server's three questions for the rest of the system. Each does nothing harmful when `API_URL` or
 * `API_SECRET` is not set, so a room runs on a laptop with no api at all, and each decides for itself what a broken
 * api means: a party should not stop because a ban list could not be read.
 */
export interface ApiEnv {
  API_URL?: string
  API_SECRET?: string
}

type Fetch = (input: string, init: RequestInit) => Promise<Response>

/** Posts to the api. Null when the api is not configured; throws when it is and the call failed. */
async function post<Body, Answer>(env: ApiEnv, path: string, body: Body, fetcher: Fetch): Promise<Answer | null> {
  if (!env.API_URL || !env.API_SECRET)
    return null
  const response = await fetcher(`${env.API_URL.replace(/\/+$/, '')}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${env.API_SECRET}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SERVER.api.timeoutMs),
  })
  if (!response.ok)
    throw new Error(`${path} answered ${response.status}`)
  // An effect is answered with no body.
  return await response.json().catch(() => ({})) as Answer
}

/** A failure is logged by its path and reason only. Request bodies hold session tokens and drawings. */
function warn(path: string, error: unknown) {
  console.warn(`api call failed: ${path}: ${error instanceof Error ? error.message : 'unknown error'}`)
}

/** Whether an admin has banned this device. False with no api, and false when the api cannot be reached. */
export async function isBanned(env: ApiEnv, deviceHash: string, fetcher: Fetch = fetch): Promise<boolean> {
  try {
    const answer = await post<BanCheckRequest, BanCheckResponse>(env, API_PATHS.banCheck, { deviceHash }, fetcher)
    return answer?.banned === true
  }
  catch (error) {
    warn(API_PATHS.banCheck, error)
    return false
  }
}

/** The packs this buyer owns. None with no api, and none when the api cannot be reached: nothing unlocks unproven. */
export async function entitlementsFor(env: ApiEnv, buyerSession: string, fetcher: Fetch = fetch): Promise<string[]> {
  try {
    const answer = await post<EntitlementsRequest, EntitlementsResponse>(env, API_PATHS.entitlements, { buyerSession }, fetcher)
    return Array.isArray(answer?.packIds) ? answer.packIds.filter(packId => typeof packId === 'string') : []
  }
  catch (error) {
    warn(API_PATHS.entitlements, error)
    return []
  }
}

/** One line that says what happened and nothing about who: no names, no hashes, no drawings. */
export function effectSummary(effect: Effect, roomCode: string): string {
  if (effect.t === 'event') {
    const props = Object.entries(effect.props).map(([key, value]) => ` ${key}=${value}`).join('')
    return `event ${effect.name} room=${roomCode}${props}`
  }
  if (effect.t === 'report')
    return `report ${effect.kind} room=${roomCode}`
  return `${effect.t} room=${roomCode}`
}

/** Passes a report or an analytics event to the api. With no api it is logged as one line and dropped. */
export async function sendEffect(env: ApiEnv, effect: Effect, roomCode: string, fetcher: Fetch = fetch): Promise<void> {
  if (effect.t === 'kicked')
    return
  try {
    const sent = await post<EffectRequest, unknown>(env, API_PATHS.effects, { roomCode, effect }, fetcher)
    // With no api this line is the only trace of the effect, and it is not a warning: nothing is wrong.
    if (sent === null)
      // eslint-disable-next-line no-console
      console.log(effectSummary(effect, roomCode))
  }
  catch (error) {
    warn(API_PATHS.effects, error)
  }
}
