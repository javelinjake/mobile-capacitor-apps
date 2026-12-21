import { ReviewError } from './log'

// Reading what a screen sends. Anything malformed is refused with a message a person can act on.

export type Body = Record<string, unknown>

export function asBody(value: unknown): Body {
  if (value === undefined || value === null)
    return {}
  if (typeof value !== 'object' || Array.isArray(value))
    throw new ReviewError('Send a JSON object.')
  return value as Body
}

export function text(body: Body, key: string): string {
  const value = body[key]
  if (typeof value !== 'string' || value.trim() === '')
    throw new ReviewError(`${key} is needed.`)
  return value
}

export function maybeText(body: Body, key: string): string | undefined {
  const value = body[key]
  if (value === undefined)
    return undefined
  if (typeof value !== 'string')
    throw new ReviewError(`${key} must be text.`)
  return value
}

/** Text, or null to clear it, or undefined when not sent. */
export function nullableText(body: Body, key: string): string | null | undefined {
  return body[key] === null ? null : maybeText(body, key)
}

export function maybeNumber(body: Body, key: string): number | undefined {
  const value = body[key]
  if (value === undefined)
    return undefined
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new ReviewError(`${key} must be a number.`)
  return value
}

export function nullableNumber(body: Body, key: string): number | null | undefined {
  return body[key] === null ? null : maybeNumber(body, key)
}

export function maybeTexts(body: Body, key: string): string[] | undefined {
  const value = body[key]
  if (value === undefined)
    return undefined
  if (!Array.isArray(value) || value.some(v => typeof v !== 'string'))
    throw new ReviewError(`${key} must be a list of text.`)
  return value as string[]
}

export function oneOf<T extends string>(value: string | undefined, allowed: readonly T[], key: string): T | undefined {
  if (value === undefined)
    return undefined
  if (!(allowed as readonly string[]).includes(value))
    throw new ReviewError(`${key} is one of ${allowed.join(', ')}.`)
  return value as T
}

export function queryNumber(query: URLSearchParams, key: string): number | undefined {
  const value = query.get(key)
  if (value === null || value === '')
    return undefined
  if (!/^\d+$/.test(value))
    throw new ReviewError(`${key} must be a whole number.`)
  return Number(value)
}

export function queryText(query: URLSearchParams, key: string): string | undefined {
  return query.get(key)?.trim() || undefined
}
