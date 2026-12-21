import type { Payload } from 'payload'

/**
 * The shared package works with whatever collections an app declares, so it cannot name them in the type system.
 * An app's generated `payload-types.ts` narrows slugs to a closed union and ids to numbers. These casts keep the
 * same code compiling both on its own and inside an app.
 */
export type AnySlug = Parameters<Payload['find']>[0]['collection']

export function asSlug(slug: string) {
  return slug as AnySlug
}

/**
 * Better Auth identifies users with strings ("42") and so does RevenueCat's app user id, but Payload's Postgres
 * ids are numbers. Comparing the two without converting matches nothing, silently. Convert at every boundary.
 */
export function toPayloadId(payload: Payload, value: string | number): string | number {
  return payload.db.defaultIDType === 'number' ? Number(value) : String(value)
}

/**
 * A bulk Local API call (`update` or `delete` with `where`) does not throw when a document fails: it lists the
 * failure in `errors` and carries on. Inside a transaction Postgres has then already aborted it, so every later
 * statement fails too. Call this on every bulk result so the failure surfaces where it happened.
 */
export function assertBulk(result: { errors?: Array<{ message?: string }> }, what: string): void {
  const errors = result.errors ?? []
  if (errors.length > 0)
    throw new Error(`${what} failed for ${errors.length} document(s): ${errors[0]?.message ?? 'unknown error'}`)
}

/** The largest id a Postgres `serial` column holds. A bigger number is no row, and asking for it is a database error. */
const MAX_SERIAL_ID = 2_147_483_647

/** Whether `value` could be an id for this database (a number-like string, in a serial column's range, when ids are numbers). */
export function isPayloadId(payload: Payload, value: string): boolean {
  return payload.db.defaultIDType === 'number' ? /^\d+$/.test(value) && Number(value) <= MAX_SERIAL_ID : value.length > 0
}
