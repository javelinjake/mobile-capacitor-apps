import type { Effect } from '@ld/roomsnug-core'

/**
 * What the room server asks of the product's api (the Payload app). The api does not have these endpoints yet: this
 * file is the contract to build them to. Every request is a `POST` of JSON to `API_URL` + the path, with
 * `Authorization: Bearer <API_SECRET>`, and any answer outside 2xx counts as a failure.
 *
 * The paths start with a feature prefix, not a collection slug, or Payload would never route them.
 */
export const API_PATHS = {
  banCheck: '/api/room-server/ban-check',
  entitlements: '/api/room-server/entitlements',
  effects: '/api/room-server/effects',
} as const

/** Has an admin banned this device from every room? Asked once for each `hello` that wants a seat. */
export interface BanCheckRequest {
  /** SHA-256 of the device id and the room server's salt, as hex. The api never sees the device id. */
  deviceHash: string
}
export interface BanCheckResponse {
  banned: boolean
}

/** Which packs has this buyer paid for? Asked when a player sends `unlock.claim`. */
export interface EntitlementsRequest {
  /** The buyer's session token, exactly as their phone sent it. The api checks it; the room server cannot. */
  buyerSession: string
}
export interface EntitlementsResponse {
  packIds: string[]
}

/** Something for the api to keep. A kick never leaves the room, so it is not one of these. */
export type SentEffect = Exclude<Effect, { t: 'kicked' }>

/**
 * A report to store (`t: 'report'`, with the hashes of both devices and a snapshot of the name or drawing), or an
 * analytics event to record (`t: 'event'`). The api stamps the time itself. Answer with any 2xx; the body is ignored.
 */
export interface EffectRequest {
  roomCode: string
  effect: SentEffect
}
