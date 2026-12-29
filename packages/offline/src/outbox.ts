import type { AsyncStorage } from './storage'
import { OUTBOX_STORAGE_VERSION } from './scope'

export interface OutboxItem<TPayload = unknown> {
  /** Stable operation id supplied by the caller. Replay is idempotent on this id. */
  id: string
  type: string
  payload: TPayload
  userId: string
  projectId: string
  createdAt: number
  attempts: number
  lastError?: string
  /** Set when the server rejected the session. The item stays with this user. */
  hold?: 'auth'
}

interface StoredOutbox {
  version: number
  items: OutboxItem[]
}

export interface OutboxSnapshot {
  items: OutboxItem[]
  isFlushing: boolean
}

export type OutboxHandler<TPayload = unknown> = (payload: TPayload, item: OutboxItem<TPayload>) => Promise<void>

export interface OutboxOptions {
  storage: AsyncStorage
  /** Already scoped, from `scopeStorageKey('outbox', projectId, userId)`. */
  storageKey: string
  userId: string
  projectId: string
  isOnline?: () => boolean
  isRetryable?: (error: unknown) => boolean
  isAuthError?: (error: unknown) => boolean
  /** Milliseconds to wait before retrying after this many retryable failures in a row. */
  retryDelay?: (attempts: number) => number
  /** The server refused the write for good and it left the queue. Tell the player. */
  onDrop?: (item: OutboxItem, error: unknown) => void
  onAuthHold?: (item: OutboxItem, error: unknown) => void
  /**
   * Whether the session the requests will carry is still this outbox's user. Checked before every write is sent: a
   * request sent after a sign-in or sign-out goes out with the next person's credentials (the cookie or bearer token
   * has already changed), so once this says no the outbox stops and keeps what is left for its owner.
   */
  ownsSession?: () => boolean
}

const MAX_RETRY_DELAY = 5 * 60_000

/** 2s, 4s, 8s ... up to five minutes. */
function defaultRetryDelay(attempts: number): number {
  return Math.min(2000 * 2 ** Math.max(attempts - 1, 0), MAX_RETRY_DELAY)
}

export function defaultIsRetryable(error: unknown): boolean {
  if (error instanceof TypeError)
    return true

  const status = readStatus(error)
  return status >= 500 || status === 429 || status === 408 || (status === 409 && !hasCode(error))
}

/**
 * Whether the server said why, with a code. A 409 that does is a refusal. One that does not is `defineAction` still
 * working on the same key: the first request got there and only its answer was lost, so it is asked again.
 */
function hasCode(error: unknown): boolean {
  const { body } = error as { body?: { errors?: { data?: { code?: unknown } | null }[] } | null }
  return body?.errors?.[0]?.data?.code !== undefined
}

export function defaultIsAuthError(error: unknown): boolean {
  return readStatus(error) === 401
}

function readStatus(error: unknown): number {
  if (!error || typeof error !== 'object')
    return 0

  const status = (error as { status?: number }).status
  return typeof status === 'number' ? status : 0
}

export function createOutbox(options: OutboxOptions) {
  const {
    storage,
    storageKey,
    userId,
    projectId,
    isOnline,
    isRetryable = defaultIsRetryable,
    isAuthError = defaultIsAuthError,
    retryDelay = defaultRetryDelay,
    onDrop,
    onAuthHold,
    ownsSession,
  } = options

  let items: OutboxItem[] = []
  let isFlushing = false
  let disposed = false
  /** The flush under way. A second caller waits for it instead of being told the queue is done while it is not. */
  let inFlight: Promise<void> | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let snapshot: OutboxSnapshot = { items, isFlushing }
  const handlers = new Map<string, OutboxHandler>()
  const listeners = new Set<() => void>()
  const syncedListeners = new Set<(item: OutboxItem) => void>()

  function publish() {
    snapshot = { items, isFlushing }
    listeners.forEach(listener => listener())
  }

  async function persist() {
    const stored: StoredOutbox = { version: OUTBOX_STORAGE_VERSION, items: [...items] }
    await storage.set(storageKey, stored)
  }

  const ready = storage.get<StoredOutbox>(storageKey)
    .then(async (stored) => {
      if (!stored)
        return

      if (stored.version !== OUTBOX_STORAGE_VERSION) {
        await storage.set(`${storageKey}:unreadable`, stored)
        await storage.remove(storageKey)
        return
      }

      items = stored.items.filter(item => item.userId === userId && item.projectId === projectId)
      publish()
    })
    .catch(() => {})

  function register<TPayload>(type: string, handler: OutboxHandler<TPayload>) {
    handlers.set(type, handler as OutboxHandler)
  }

  async function enqueue<TPayload>(type: string, payload: TPayload, id: string): Promise<OutboxItem<TPayload>> {
    await ready

    const existing = items.find(item => item.id === id)
    if (existing)
      return existing as OutboxItem<TPayload>

    const item: OutboxItem<TPayload> = {
      id,
      type,
      payload,
      userId,
      projectId,
      createdAt: Date.now(),
      attempts: 0,
    }

    items = [...items, item]
    await persist()
    publish()
    return item
  }

  async function remove(id: string) {
    items = items.filter(item => item.id !== id)
    await persist()
    publish()
  }

  async function hold(id: string, error: unknown) {
    const message = error instanceof Error ? error.message : 'Session expired'
    let held: OutboxItem | undefined
    items = items.map((item) => {
      if (item.id !== id)
        return item
      held = { ...item, hold: 'auth', lastError: message }
      return held
    })
    await persist()
    publish()
    if (held)
      onAuthHold?.(held, error)
  }

  async function drop(id: string, error: unknown) {
    const item = items.find(entry => entry.id === id)
    if (item)
      onDrop?.(item, error)
    await remove(id)
  }

  function cancelRetry() {
    if (retryTimer !== undefined)
      clearTimeout(retryTimer)
    retryTimer = undefined
  }

  /**
   * A retryable failure (offline, 5xx, 429) never drops the item. It keeps its
   * place, counts the attempt and the outbox flushes again after a back-off.
   */
  async function deferRetry(id: string, error: unknown) {
    let attempts = 0
    items = items.map((item) => {
      if (item.id !== id)
        return item
      attempts = item.attempts + 1
      return { ...item, attempts, lastError: error instanceof Error ? error.message : String(error) }
    })
    await persist()
    publish()

    cancelRetry()
    if (disposed || attempts === 0)
      return

    retryTimer = setTimeout(() => {
      retryTimer = undefined
      void flush()
    }, retryDelay(attempts))
  }

  async function releaseAuthHolds() {
    await ready
    if (!items.some(item => item.hold === 'auth'))
      return

    items = items.map(item => item.hold === 'auth' ? { ...item, hold: undefined, lastError: undefined } : item)
    await persist()
    publish()
  }

  /**
   * Whether a write may go out now: this outbox has not been replaced, and the session the request will carry is
   * still its owner's. Checked after every wait, so a switch while a write was in flight stops the next one.
   */
  function canDispatch() {
    return !disposed && (ownsSession?.() ?? true)
  }

  /**
   * Sends what is queued, in order. A call while a flush is running waits for that one rather than returning at once,
   * so "flush, then switch account" really waits for the writes to finish or stop.
   */
  function flush(): Promise<void> {
    if (inFlight)
      return inFlight
    if (!canDispatch())
      return Promise.resolve()
    inFlight = drain().finally(() => {
      inFlight = undefined
    })
    return inFlight
  }

  async function drain(): Promise<void> {
    // This flush is the retry; a failure below schedules the next one.
    cancelRetry()
    isFlushing = true
    publish()

    try {
      await ready

      if (isOnline && !isOnline())
        return

      for (const item of [...items]) {
        if (item.userId !== userId || item.projectId !== projectId || item.hold === 'auth')
          continue
        // Disposed or signed out while the last write was in flight: what is left stays queued for its owner.
        if (!canDispatch())
          break

        const handler = handlers.get(item.type)
        if (!handler) {
          onDrop?.(item, new Error(`No outbox handler registered for "${item.type}"`))
          await remove(item.id)
          continue
        }

        try {
          await handler(item.payload, item)
          await remove(item.id)
          syncedListeners.forEach(listener => listener(item))
        }
        catch (error) {
          if (isAuthError(error)) {
            await hold(item.id, error)
            break
          }

          if (!isRetryable(error)) {
            await drop(item.id, error)
            continue
          }

          // Stop here so later writes never land before this one.
          await deferRetry(item.id, error)
          break
        }
      }
    }
    finally {
      isFlushing = false
      publish()
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  function onSynced(listener: (item: OutboxItem) => void) {
    syncedListeners.add(listener)
    return () => syncedListeners.delete(listener)
  }

  async function clear() {
    await ready
    items = []
    await persist()
    publish()
  }

  /**
   * Stop for good. Call it when this user's outbox is replaced (sign-out, account switch). A write already in flight
   * finishes; nothing after it is sent, and it all stays stored for this user. `settled()` waits for that write.
   */
  function dispose() {
    disposed = true
    cancelRetry()
  }

  /** Resolves once no write is in flight. */
  function settled(): Promise<void> {
    return inFlight ?? Promise.resolve()
  }

  /** The writes still queued for this user, ready to send (not held for a new sign-in). */
  function pending() {
    return items.filter(item => item.userId === userId && item.projectId === projectId && item.hold !== 'auth')
  }

  return {
    ready,
    register,
    enqueue,
    remove,
    flush,
    settled,
    pending,
    canDispatch,
    hold,
    drop,
    subscribe,
    onSynced,
    releaseAuthHolds,
    clear,
    dispose,
    deferRetry,
    getSnapshot: () => snapshot,
    getItems: () => items,
    isAuthError,
    isRetryable,
  }
}

export type Outbox = ReturnType<typeof createOutbox>

/**
 * Persist the operation before attempting it, including while online.
 * `'queued'` means it is durable on this device. Only a confirmed handler
 * success removes it.
 */
export async function runOrQueue<TPayload>(
  outbox: Outbox,
  type: string,
  payload: TPayload,
  operationId: string,
  run: (payload: TPayload) => Promise<unknown>,
): Promise<'sent' | 'queued'> {
  await outbox.enqueue(type, payload, operationId)
  // Signed out or switched while it was being stored: keep it for its owner rather than send it as someone else.
  if (!outbox.canDispatch())
    return 'queued'

  try {
    await run(payload)
    await outbox.remove(operationId)
    return 'sent'
  }
  catch (error) {
    if (outbox.isAuthError(error)) {
      await outbox.hold(operationId, error)
      return 'queued'
    }

    if (!outbox.isRetryable(error)) {
      await outbox.drop(operationId, error)
      throw error
    }

    await outbox.deferRetry(operationId, error)
    return 'queued'
  }
}
