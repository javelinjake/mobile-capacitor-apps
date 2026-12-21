// API-Football counts requests by the day and by the minute, and says what is left in headers on every answer:
// `x-ratelimit-requests-remaining` for the day, `x-ratelimit-remaining` for the minute. This reads them, waits out the
// minute when it runs dry, and stops the run before the day's allowance falls below what is to be kept.

export class AllowanceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AllowanceError'
  }
}

export interface Allowance {
  /** Requests made by this process. */
  used: number
  /** What the last answer said was left today and this minute. */
  day: number | null
  minute: number | null
}

export interface MeterOptions {
  fetch?: typeof fetch
  /** Stop once a request would leave fewer than this many for the day (default 10). */
  keep?: number
  /** The most requests this process may make (default: no limit beyond `keep`). */
  max?: number
  sleep?: (ms: number) => Promise<void>
  log?: (line: string) => void
}

const count = (value: string | null) => (value !== null && /^\d+$/.test(value.trim()) ? Number(value) : null)

/** A `fetch` that keeps to API-Football's allowance. `allowance` reports what it has seen. */
export function meteredFetch(options: MeterOptions = {}): { fetch: typeof fetch, allowance: Allowance } {
  const send = options.fetch ?? fetch
  const sleep = options.sleep ?? (ms => new Promise<void>(resolve => setTimeout(resolve, ms)))
  const keep = options.keep ?? 10
  const allowance: Allowance = { used: 0, day: null, minute: null }
  const metered = async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    if (options.max !== undefined && allowance.used >= options.max)
      throw new AllowanceError(`API-Football: this run may make ${options.max} requests, and has.`)
    if (allowance.day !== null && allowance.day <= keep)
      throw new AllowanceError(`API-Football: ${allowance.day} requests left today, and ${keep} are kept back. Carry on tomorrow.`)
    if (allowance.minute !== null && allowance.minute <= 0) {
      options.log?.('API-Football: this minute\'s requests are used; waiting a minute.')
      await sleep(61_000)
    }
    const response = await send(input, init)
    allowance.used++
    // Its servers do not agree on the day's count (answers a few seconds apart said 94, then 99), so the lowest seen
    // is the one believed.
    const day = count(response.headers.get('x-ratelimit-requests-remaining'))
    allowance.day = day === null ? allowance.day : Math.min(day, allowance.day ?? day)
    allowance.minute = count(response.headers.get('x-ratelimit-remaining'))
    const path = new URL(String(input instanceof Request ? input.url : input)).pathname
    options.log?.(`API-Football ${path}: request ${allowance.used} this run, ${allowance.day ?? '?'} left today, ${allowance.minute ?? '?'} this minute.`)
    return response
  }
  return { fetch: metered as typeof fetch, allowance }
}

/** `v3.football.api-sports.io` or a full address; either way, the address without a trailing slash. */
export function baseUrl(value: string | undefined, fallback: string): string {
  const raw = value?.trim() || fallback
  return (/^https?:\/\//.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, '')
}
