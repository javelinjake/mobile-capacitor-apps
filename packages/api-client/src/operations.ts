import { newIdempotencyKey } from './client'
import { isApiError } from './errors'

// One intent, one Idempotency-Key, until the server has answered it. A costly action (a purchase, a pack, a match
// kicked off) whose answer is lost on the way back may still have been applied; sending it again with a new key
// would apply it twice. Sent again with the key it was first sent with, the server replays the first answer instead
// (`defineAction`). So an intent keeps its key, through a reload or a restart, until an answer comes back. Once
// answered, the same intent again is a new one (a deliberate second purchase) and gets a new key.
//
// An intent is the account, the action and the body as first sent, plus what the player was shown (`subject`, an
// offer or a quote) when that is not in the body. A different body is a different intent: its key is never reused
// for it, since the server replays by key alone. Keys are kept no longer than `retainMs`, well inside the server's
// own retention (`SERVER_KEY_RETENTION_MS`), so a reused key is always one the server still knows. What is stored is
// the account id, the action, the body and the key: never a credential.

/** How long the server keeps an action's key and answer (`pruneIdempotencyKeys`). */
export const SERVER_KEY_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

/** How long a client keeps an unanswered intent's key by default: a day. */
export const OPERATION_RETAIN_MS = 24 * 60 * 60 * 1000

export interface OperationIntent {
  /** The signed-in account: another account's same tap is another intent. */
  account: string
  /** The action's path, as sent. */
  action: string
  /** The body, as first sent. */
  body: Record<string, unknown>
  /** What the player was shown, when the body does not carry it: an offer, a quote, an entity's id. */
  subject?: string
}

export interface OperationRecord {
  id: string
  account: string
  action: string
  key: string
  startedAt: number
}

/** Where unanswered intents are kept between launches. Not for credentials, and none are put there. */
export interface OperationStorage {
  get: (name: string) => Promise<string | null>
  set: (name: string, value: string) => Promise<void>
}

export interface OperationsOptions {
  /** The device clock, used only to let old keys go. */
  now: () => number
  retainMs?: number
  storage?: OperationStorage
  /** The storage entry's name. */
  name?: string
  newKey?: () => string
}

/**
 * Whether a failed request was answered by the server, so the intent is settled: a refusal (4xx). No answer
 * (offline, a dropped connection), the server failing (5xx), busy (429), timed out (408) or still working on the
 * same key (409) is not: the intent keeps its key, to be sent again.
 */
export function operationAnswered(error: unknown): boolean {
  return isApiError(error) && error.status >= 400 && error.status < 500 && ![408, 409, 429].includes(error.status)
}

/** A JSON text of a value with every object's keys in order, so the same body is the same intent. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value))
    return `[${value.map(item => stableJson(item ?? null)).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

export function operationId(intent: OperationIntent): string {
  return stableJson([intent.account, intent.action, intent.subject ?? null, intent.body])
}

export type Operations = ReturnType<typeof createOperations>

export function createOperations(options: OperationsOptions) {
  const retainMs = options.retainMs ?? OPERATION_RETAIN_MS
  if (retainMs >= SERVER_KEY_RETENTION_MS)
    throw new Error('Keep operation keys for less time than the server keeps them.')
  const name = options.name ?? 'operations'
  const newKey = options.newKey ?? newIdempotencyKey
  let records: Map<string, OperationRecord> | null = null
  let loading: Promise<Map<string, OperationRecord>> | null = null
  let saving: Promise<void> = Promise.resolve()

  const fresh = (record: OperationRecord) => options.now() - record.startedAt < retainMs && record.startedAt <= options.now() + retainMs

  async function load() {
    if (records)
      return records
    loading ??= (async () => {
      let stored: OperationRecord[] = []
      try {
        const text = await options.storage?.get(name)
        const parsed: unknown = text ? JSON.parse(text) : []
        stored = Array.isArray(parsed) ? parsed.filter(isRecord) : []
      }
      catch {
        stored = []
      }
      records ??= new Map(stored.filter(fresh).map(record => [record.id, record]))
      return records
    })()
    return loading
  }

  function save(all: Map<string, OperationRecord>) {
    const storage = options.storage
    if (!storage)
      return saving
    const text = JSON.stringify([...all.values()])
    saving = saving.then(() => storage.set(name, text)).catch(() => undefined)
    return saving
  }

  /** The key for an intent: the one it was first sent with, while it is unanswered, or a new one. */
  async function begin(intent: OperationIntent): Promise<OperationRecord> {
    const all = await load()
    for (const [id, record] of all) {
      if (!fresh(record))
        all.delete(id)
    }
    const id = operationId(intent)
    const known = all.get(id)
    if (known)
      return known
    const made: OperationRecord = { id, account: intent.account, action: intent.action, key: newKey(), startedAt: options.now() }
    all.set(id, made)
    await save(all)
    return made
  }

  /** The server answered this intent: the same tap again is a new one. */
  async function settle(record: OperationRecord) {
    const all = await load()
    if (all.get(record.id)?.key !== record.key)
      return
    all.delete(record.id)
    await save(all)
  }

  /** Intents sent and not answered, for an account (and an action): to reconcile before offering them again. */
  async function unresolved(account: string, action?: string): Promise<OperationRecord[]> {
    const all = await load()
    return [...all.values()].filter(record => record.account === account && (action === undefined || record.action === action) && fresh(record))
  }

  /**
   * Sends an intent with its key, and settles it once the server has answered (its answer, or a refusal). With no
   * answer the intent keeps its key, and sending it again asks the server for the first answer.
   */
  async function run<T>(intent: OperationIntent, send: (key: string) => Promise<T>): Promise<T> {
    const record = await begin(intent)
    let result: T
    try {
      result = await send(record.key)
    }
    catch (error) {
      if (operationAnswered(error))
        await settle(record)
      throw error
    }
    await settle(record)
    return result
  }

  return { begin, settle, unresolved, run }
}

function isRecord(value: unknown): value is OperationRecord {
  const record = value as Partial<OperationRecord> | null
  return Boolean(record && typeof record.id === 'string' && typeof record.account === 'string' && typeof record.action === 'string' && typeof record.key === 'string' && typeof record.startedAt === 'number')
}
