import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { pruneIdempotencyKeys } from '../actions'
import { serverNow } from '../clock'
import { resolveBackendEnv } from '../env'
import { pruneRateLimits } from '../rate-limit'
import { bearerValue, secretMatches } from '../secret'

export interface CronContext {
  payload: Payload
  req: PayloadRequest
  /** The server's clock (`serverNow`): `X-Debug-Now` moves it in tests when `ALLOW_TIME_TRAVEL=1`. */
  now: number
}

export interface DefineCronOptions {
  /** Path under `/api`, by convention `/cron/<name>`. Wire it to a Vercel cron in the api's `vercel.json`. */
  path: string
  /** Runs once per call. Its answer is the JSON response, after `ok: true`. */
  handler: (ctx: CronContext) => Promise<Record<string, unknown>>
  /** The shared secret. Default: `CRON_SECRET`, read when the request arrives. */
  secret?: string
}

/**
 * A scheduled job as an endpoint: `GET /api/<path>`, callable only with `Authorization: Bearer <CRON_SECRET>` (Vercel
 * Cron sends it). 503 when the api has no `CRON_SECRET`, 401 for a wrong or missing one. Make the handler safe to run
 * twice: a cron can retry, and the job should find there is nothing left to do.
 */
export function defineCron(options: DefineCronOptions): Endpoint {
  return {
    path: options.path,
    method: 'get',
    handler: async (req) => {
      const secret = options.secret ?? resolveBackendEnv().cronSecret
      if (!secret)
        return Response.json({ errors: [{ message: 'Cron is not configured.' }] }, { status: 503 })
      if (!secretMatches(bearerValue(req.headers.get('authorization')), secret))
        return Response.json({ errors: [{ message: 'Unauthorized.' }] }, { status: 401 })

      const result = await options.handler({ payload: req.payload, req, now: serverNow(req) })
      return Response.json({ ok: true, ...result })
    },
  }
}

export interface CronOptions {
  /** `CRON_SECRET`. Vercel Cron sends it as `Authorization: Bearer <secret>`. */
  secret: string | undefined
  /** App-specific housekeeping, e.g. expiring old fixtures. Returns a count for the response. */
  extra?: (payload: Payload) => Promise<Record<string, number>> | Record<string, number>
}

/** `GET /api/cron/cleanup`: prunes idempotency keys and rate-limit rows. Wired to a daily Vercel cron. */
export function createCleanupEndpoint(options: CronOptions): Endpoint {
  return defineCron({
    path: '/cron/cleanup',
    // An empty string keeps "not configured" rather than falling back to the environment.
    secret: options.secret ?? '',
    handler: async ({ payload }) => ({
      removed: {
        idempotencyKeys: await pruneIdempotencyKeys(payload),
        rateLimits: await pruneRateLimits(payload),
        ...await options.extra?.(payload),
      },
    }),
  })
}
