import type { LookupLimiter } from './limiter-object'
import type { RoomObject } from './room-object'

/** What the Worker is given: its two Durable Object namespaces, and its settings and secrets. */
export interface Env {
  ROOMS: DurableObjectNamespace<RoomObject>
  LIMITER: DurableObjectNamespace<LookupLimiter>
  /** Comma separated origins that may call the server. `*` allows all (local development). */
  ALLOWED_ORIGINS?: string
  /** Secret. Mixed into every device hash. Changing it forgets every ban and every kick. */
  DEVICE_SALT?: string
  /** `1` lets the server use the development salt when DEVICE_SALT is not set. Only `pnpm dev` sets it. */
  ALLOW_DEV_SALT?: string
  /** The product api's address, and the secret it shares with this server. Both unset: the server runs alone. */
  API_URL?: string
  API_SECRET?: string
}
