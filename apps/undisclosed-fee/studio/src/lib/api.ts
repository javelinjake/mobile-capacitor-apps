// Talking to Studio's server. Every screen goes through here; the types are the pipeline's own, so they cannot drift.

export type { Calendar, Career, Check, DayQuestion, DayView, EntityHit, Exported, Facets, JobView, ListSummary, ListTemplate, ListView, LogEntry, MatchGroup, MemberView, Namesake, PersonHit, PersonView, Preflight, QuestionSummary, QuestionView, Sport, Summary, Thing } from '@ld/undisclosed-fee-pipeline'

/** A refusal from the server, with the message to show as it is. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined && method === 'GET' ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body),
  })
  if (response.status === 204)
    return undefined as T
  const data = await response.json().catch(() => null) as { error?: string } | null
  if (!response.ok)
    throw new ApiError(data?.error ?? `Studio answered ${response.status}.`, response.status)
  return data as T
}

/** A query string from the values that are set. */
export function search(params: Record<string, string | number | boolean | undefined | null>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '')
      query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}
