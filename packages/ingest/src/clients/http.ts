export interface HttpOptions {
  userAgent: string
  /** The least time between the start of one request and the next. */
  minIntervalMs?: number
  /** The longest a server's Retry-After is waited out. Longer, and the call fails with `RateLimitedError`. */
  maxWaitMs?: number
  attempts?: number
  timeoutMs?: number
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  log?: (line: string) => void
}

export class HttpError extends Error {
  constructor(readonly status: number, readonly url: string) {
    super(`HTTP ${status} from ${new URL(url).host}`)
    this.name = 'HttpError'
  }
}

export class RateLimitedError extends Error {
  constructor(readonly retryAfterMs: number, url: string) {
    super(`${new URL(url).host} asked for a pause of ${Math.ceil(retryAfterMs / 1000)} seconds. Run the command again after that; it carries on where it stopped.`)
    this.name = 'RateLimitedError'
  }
}

export interface PoliteHttp {
  json: <T>(url: string, init?: { method?: string, headers?: Record<string, string>, body?: string }) => Promise<T>
}

/** One request at a time, spaced out, that waits when told to and backs off when a server is struggling. */
export function politeHttp(options: HttpOptions): PoliteHttp {
  const send = options.fetch ?? fetch
  const sleep = options.sleep ?? (ms => new Promise<void>(resolve => setTimeout(resolve, ms)))
  const attempts = options.attempts ?? 5
  const maxWaitMs = options.maxWaitMs ?? 30 * 60_000
  let queue: Promise<unknown> = Promise.resolve()
  let last = 0

  async function run<T>(url: string, init: { method?: string, headers?: Record<string, string>, body?: string }): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const wait = last + (options.minIntervalMs ?? 0) - Date.now()
      if (wait > 0)
        await sleep(wait)
      last = Date.now()
      let status = 0
      let retryAfter = 0
      try {
        const response = await send(url, { ...init, headers: { 'User-Agent': options.userAgent, 'Accept': 'application/json', ...init.headers }, signal: AbortSignal.timeout(options.timeoutMs ?? 70_000) })
        if (response.ok)
          return await response.json() as T
        status = response.status
        retryAfter = Number(response.headers.get('retry-after') ?? 0) * 1000
      }
      catch (error) {
        // A network failure, a timeout or a body cut short.
        if (attempt >= attempts)
          throw error
      }
      if (status !== 0 && status !== 429 && status < 500)
        throw new HttpError(status, url)
      if (retryAfter > maxWaitMs)
        throw new RateLimitedError(retryAfter, url)
      if (attempt >= attempts)
        throw new HttpError(status, url)
      const pause = Math.max(retryAfter, 2000 * 2 ** (attempt - 1))
      options.log?.(`${new URL(url).host}: ${status || 'no answer'}, trying again in ${Math.ceil(pause / 1000)}s.`)
      await sleep(pause)
    }
  }

  return {
    json<T>(url: string, init = {}) {
      const next = queue.then(() => run<T>(url, init))
      queue = next.catch(() => {})
      return next
    },
  }
}
