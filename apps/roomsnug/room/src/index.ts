import type { Env } from './env'
import { themeIdFor } from '@ld/roomsnug-content/themes'
import { DEFAULT_CONFIG, isRoomCode, normaliseCode } from '@ld/roomsnug-core'
import { createRng } from '@ld/utils/random/rng'
import { claimCode } from './codes'
import { SERVER } from './config'
import { randomHex, randomSeed } from './hash'
import { json } from './http'
import { ipKey } from './limiter'
import { corsHeaders, originAllowed, parseOrigins, PREFLIGHT_HEADERS } from './origins'
import { deviceSalt, MISSING_SALT } from './salt'

export { LookupLimiter } from './limiter-object'
export { RoomObject } from './room-object'

/**
 * The Worker in front of the rooms. It makes rooms, answers "is there a room with this code?", and passes WebSocket
 * upgrades to the right room object. It holds no state of its own.
 *
 *   POST /rooms               201 { code, joinToken } | 429 { error: 'slow-down' }
 *   GET  /rooms/:code         200 the room's summary | 404 { error: 'no-room' } | 429 { error: 'slow-down' }
 *   GET  /rooms/:code/ws?t=   WebSocket | 403 wrong token | 404 no room | 429
 */

const CONFIG = DEFAULT_CONFIG

/** POST /rooms: a new, empty room. Whoever joins first becomes its host. */
async function createRoom(env: Env): Promise<Response> {
  const joinToken = randomHex()
  const seed = randomHex()
  const themeId = themeIdFor(Date.now())
  const code = await claimCode({
    rng: createRng(randomSeed()),
    config: CONFIG,
    blocklist: SERVER.codes.blocklist,
    maxTries: SERVER.codes.maxTries,
    claim: candidate => env.ROOMS.getByName(candidate).create({ code: candidate, joinToken, seed, themeId }),
  })
  return code ? json(201, { code, joinToken }) : json(503, { error: 'try-again' })
}

/**
 * Runs a request under the per-address limit and counts it if `counts` says so. Lookups and room-making are counted
 * apart, so a party that has just made its room can still look it up.
 */
async function limited(
  scope: 'lookup' | 'create',
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  counts: (response: Response) => boolean,
  run: () => Promise<Response>,
): Promise<Response> {
  const limiter = env.LIMITER.getByName(`${scope}:${ipKey(request.headers.get('CF-Connecting-IP'))}`)
  const waitMs = await limiter.take()
  if (waitMs > 0)
    return json(429, { error: 'slow-down' }, { 'Retry-After': String(Math.ceil(waitMs / 1000)) })
  // Counted unless it turns out well, so a request that throws is never free.
  let counted = true
  try {
    const response = await run()
    counted = counts(response)
    return response
  }
  finally {
    ctx.waitUntil(limiter.settle(counted))
  }
}

/**
 * A lookup that answers 404 or 403 failed, on either route: the WebSocket route says whether a code exists just as
 * the summary does, so it is guarded the same way. A lookup that finds its room is free.
 */
const failedLookup = (response: Response) => response.status === 404 || response.status === 403
/** Every room made is counted: there is no such thing as a free one. */
const always = () => true

/** The room code in a URL, as typed: any case, and a stray dash or space forgiven. Null when it is not a code. */
function codeFrom(segment: string): string | null {
  const code = normaliseCode(segment, CONFIG)
  return isRoomCode(code, CONFIG) ? code : null
}

const noRoom = () => json(404, { error: 'no-room' })

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const [first, segment, last, ...rest] = new URL(request.url).pathname.split('/').filter(Boolean)
  if (first !== 'rooms' || rest.length > 0)
    return json(404, { error: 'not-found' })
  if (segment === undefined)
    return request.method === 'POST' ? limited('create', request, env, ctx, always, () => createRoom(env)) : json(405, { error: 'method-not-allowed' })
  if (request.method !== 'GET')
    return json(405, { error: 'method-not-allowed' })

  if (last === undefined) {
    return limited('lookup', request, env, ctx, failedLookup, async () => {
      const code = codeFrom(segment)
      const summary = code ? await env.ROOMS.getByName(code).summary() : null
      return summary && !summary.ended ? json(200, summary) : noRoom()
    })
  }

  if (last !== 'ws')
    return json(404, { error: 'not-found' })
  if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
    return json(426, { error: 'websocket-only' }, { Upgrade: 'websocket' })
  return limited('lookup', request, env, ctx, failedLookup, async () => {
    const code = codeFrom(segment)
    return code ? env.ROOMS.getByName(code).fetch(request) : noRoom()
  })
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    // A deployed server with no secret salt refuses everything rather than hash devices with a public one.
    if (deviceSalt(env) === null) {
      console.error(MISSING_SALT)
      return json(503, { error: 'not-configured' })
    }
    const origins = parseOrigins(env.ALLOWED_ORIGINS)
    const origin = request.headers.get('Origin')
    // The same check for plain requests and for WebSocket upgrades, which browsers do not hold to CORS at all.
    if (!originAllowed(origin, origins))
      return json(403, { error: 'bad-origin' })
    const cors = corsHeaders(origin, origins)
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: { ...cors, ...PREFLIGHT_HEADERS } })

    const response = await route(request, env, ctx)
    // A response that carries a WebSocket is handed back untouched: copying it would drop the socket.
    if (response.webSocket)
      return response
    const headers = new Headers(response.headers)
    for (const [name, value] of Object.entries(cors))
      headers.set(name, value)
    return new Response(response.body, { status: response.status, headers })
  },
} satisfies ExportedHandler<Env>
