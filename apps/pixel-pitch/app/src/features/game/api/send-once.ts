import { createOperations, newIdempotencyKey } from '@ld/api-client'
import { getApi } from '@/lib/api/client'
import { preferenceStorage } from '@/lib/platform/storage'
import { useAuthStore } from '@/stores/auth.store'

// Every write the game sends goes once per intent (`createOperations`): it keeps the Idempotency-Key it was first sent
// with until the server answers, through a reload or a restart. A tap again after an answer was lost (a pack bought,
// a friendly played, energy refilled) is asked of the server with that key, and the server replays what it did then
// instead of charging, granting or kicking off a second time. Once answered, the same tap is a new intent.
// The device clock here only lets old keys go after a day; the server owns game time.

const operations = createOperations({ now: () => Date.now(), storage: preferenceStorage, name: 'game-operations' })

/** A write, sent once per intent: the account, the path and the body (`subject`: what was shown, if not in it). */
export function sendOnce<T>(path: string, body: Record<string, unknown> = {}, subject?: string): Promise<T> {
  const account = useAuthStore.getState().userId
  if (!account)
    return getApi().action<T>(path, body, newIdempotencyKey())
  return operations.run({ account, action: path, body, subject }, key => getApi().action<T>(path, body, key))
}

/** A read sent as an action: a new key every time, so the answer is fresh and never a replay. */
export function readAction<T>(path: string, body: Record<string, unknown> = {}): Promise<T> {
  return getApi().action<T>(path, body, newIdempotencyKey())
}
