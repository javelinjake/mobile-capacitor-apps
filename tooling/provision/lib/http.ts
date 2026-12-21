export type Fetch = typeof fetch

export class ProviderError extends Error {
  readonly status: number
  readonly provider: string

  constructor(provider: string, status: number, message: string) {
    super(`${provider} ${status}: ${message}`)
    this.provider = provider
    this.status = status
  }
}

export interface RequestOptions {
  method?: string
  headers?: Record<string, string>
  body?: unknown
  /** Statuses returned to the caller instead of thrown, such as 404 for "not found". */
  allow?: number[]
}

export interface Response<T> {
  status: number
  data: T
}

/**
 * JSON request with errors that never include request bodies or headers, so a
 * secret sent to a provider cannot end up in a terminal or log.
 */
export async function requestJson<T = any>(fetchImpl: Fetch, provider: string, url: string, options: RequestOptions = {}): Promise<Response<T>> {
  const headers: Record<string, string> = { accept: 'application/json', ...options.headers }
  let body: string | undefined
  if (options.body !== undefined) {
    if (typeof options.body === 'string') {
      body = options.body
    }
    else {
      body = JSON.stringify(options.body)
      headers['content-type'] ??= 'application/json'
    }
  }
  const response = await fetchImpl(url, { method: options.method ?? 'GET', headers, body })
  const text = await response.text()
  let data: any = text
  try {
    data = text ? JSON.parse(text) : null
  }
  catch {}
  if (response.ok || options.allow?.includes(response.status))
    return { status: response.status, data: data as T }
  throw new ProviderError(provider, response.status, describeError(data))
}

function describeError(data: any): string {
  if (!data)
    return 'empty response'
  if (typeof data === 'string')
    return data.slice(0, 300)
  const message = data.error?.message ?? data.message ?? data.error ?? data.code
  return typeof message === 'string' ? message : JSON.stringify(data).slice(0, 300)
}
