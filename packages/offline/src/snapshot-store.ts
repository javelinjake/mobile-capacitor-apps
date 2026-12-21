/**
 * Keeps one small, versioned record (a game save) in two alternating slots, so a write that fails half way, or a
 * corrupt latest copy, never loses the last good one.
 *
 * Each write goes to the slot that does not hold the newest good record, with a higher sequence number and a checksum,
 * and is read back before it counts. Loading takes the highest-numbered record that parses, matches its checksum and
 * passes the app's own `decode`. The checksum finds damage, not cheating.
 *
 * A record the app says is from a newer build (`future`) is never overwritten: saving stays refused, so an older
 * build cannot replace progress with an empty game. When records exist and none is good, saving is refused too, until
 * the app calls `reset` after asking the player.
 */
export interface SnapshotStorage {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string) => Promise<void>
  remove: (key: string) => Promise<void>
}

/** What the app's `decode` says about a stored value. */
export type SnapshotDecode<T> = { ok: true, value: T } | { ok: false, reason: 'future' | 'invalid', detail?: string }

export interface SnapshotStoreOptions<T> {
  storage: SnapshotStorage
  /** The two slots are kept at `<key>.a` and `<key>.b`. Scope it to the game and profile. */
  key: string
  decode: (raw: unknown) => SnapshotDecode<T>
  /** Turns a value into what is stored, as JSON. The value itself by default. */
  encode?: (value: T) => unknown
}

export type SnapshotLoad<T>
  = | { kind: 'empty' }
    | { kind: 'loaded', value: T, sequence: number, /** A record that may be newer was unreadable, so this may be an older save. */ fellBack: boolean }
    | { kind: 'future' }
    | { kind: 'corrupt', detail: string[] }

export type SnapshotStatus = 'idle' | 'saving' | 'saved' | 'failed' | 'locked'
export type SnapshotSave = { ok: true, sequence: number } | { ok: false, reason: 'locked' | 'failed', detail?: string }

export interface SnapshotStore<T> {
  load: () => Promise<SnapshotLoad<T>>
  /**
   * Writes `value`. Writes run one at a time; if several are asked for while one is running, only the latest is
   * written next, and every caller is answered by that write.
   */
  save: (value: T) => Promise<SnapshotSave>
  /** Removes both slots and allows saving again. Ask the player first. */
  reset: () => Promise<void>
  status: () => SnapshotStatus
  subscribe: (listener: (status: SnapshotStatus) => void) => () => void
}

const RECORD_VERSION = 1
const SLOTS = ['a', 'b'] as const
type Slot = typeof SLOTS[number]

interface StoredRecord {
  v: number
  seq: number
  sum: string
  payload: unknown
}

/** FNV-1a, 32 bits, as eight hex digits. */
export function checksum(text: string): string {
  let hash = 0x811C9DC5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

type Read<T> = { slot: Slot, seq: number } & ({ state: 'good', value: T } | { state: 'future' } | { state: 'bad', detail: string })

function readRecord<T>(slot: Slot, text: string, decode: SnapshotStoreOptions<T>['decode']): Read<T> {
  let record: StoredRecord
  try {
    record = JSON.parse(text) as StoredRecord
  }
  catch {
    return { slot, seq: -1, state: 'bad', detail: `${slot}: not JSON` }
  }
  if (typeof record !== 'object' || record === null || !Number.isSafeInteger(record.seq) || record.seq < 1)
    return { slot, seq: -1, state: 'bad', detail: `${slot}: no sequence` }
  if (typeof record.v === 'number' && record.v > RECORD_VERSION)
    return { slot, seq: record.seq, state: 'future' }
  if (record.v !== RECORD_VERSION || record.sum !== checksum(JSON.stringify(record.payload)))
    return { slot, seq: record.seq, state: 'bad', detail: `${slot}: checksum` }
  const decoded = decode(record.payload)
  if (decoded.ok)
    return { slot, seq: record.seq, state: 'good', value: decoded.value }
  if (decoded.reason === 'future')
    return { slot, seq: record.seq, state: 'future' }
  return { slot, seq: record.seq, state: 'bad', detail: `${slot}: ${decoded.detail ?? 'invalid'}` }
}

export function createSnapshotStore<T>(options: SnapshotStoreOptions<T>): SnapshotStore<T> {
  const { storage, key, decode, encode = (value: T) => value } = options
  const slotKey = (slot: Slot) => `${key}.${slot}`
  /** The slot holding the newest good record, and its sequence. Null until loaded or first saved. */
  let newest: { slot: Slot, seq: number } | null = null
  /** The highest sequence seen in either slot, good or not, so a new write always outranks it. */
  let highest = 0
  let locked = false
  let loaded = false
  let current: SnapshotStatus = 'idle'
  const listeners = new Set<(status: SnapshotStatus) => void>()
  const setStatus = (status: SnapshotStatus) => {
    if (status === current)
      return
    current = status
    for (const listener of listeners)
      listener(status)
  }

  async function load(): Promise<SnapshotLoad<T>> {
    const texts = await Promise.all(SLOTS.map(slot => storage.get(slotKey(slot))))
    const reads = SLOTS.flatMap((slot, index) => (texts[index] == null ? [] : [readRecord(slot, texts[index], decode)]))
    loaded = true
    highest = Math.max(0, ...reads.map(read => read.seq))
    const byNewest = [...reads].sort((a, b) => b.seq - a.seq)
    if (byNewest.length === 0) {
      newest = null
      return { kind: 'empty' }
    }
    if (byNewest.some(read => read.state === 'future')) {
      locked = true
      setStatus('locked')
      return { kind: 'future' }
    }
    const good = byNewest.find(read => read.state === 'good')
    if (!good || good.state !== 'good') {
      locked = true
      setStatus('locked')
      return { kind: 'corrupt', detail: byNewest.map(read => (read.state === 'bad' ? read.detail : read.slot)) }
    }
    newest = { slot: good.slot, seq: good.seq }
    // A record too damaged to show its sequence may have been the newer one.
    const fellBack = byNewest.some(read => read !== good && read.state === 'bad' && (read.seq < 0 || read.seq > good.seq))
    return { kind: 'loaded', value: good.value, sequence: good.seq, fellBack }
  }

  async function write(value: T): Promise<SnapshotSave> {
    if (!loaded)
      await load()
    if (locked)
      return { ok: false, reason: 'locked' }
    const slot: Slot = newest?.slot === 'a' ? 'b' : 'a'
    const seq = highest + 1
    const payload = encode(value)
    const text = JSON.stringify({ v: RECORD_VERSION, seq, sum: checksum(JSON.stringify(payload)), payload } satisfies StoredRecord)
    try {
      await storage.set(slotKey(slot), text)
      const back = await storage.get(slotKey(slot))
      if (back !== text)
        throw new Error('read back differently')
    }
    catch (error) {
      // The other slot still holds the last good record. Never reuse this sequence: the slot may hold part of it.
      highest = seq
      return { ok: false, reason: 'failed', detail: error instanceof Error ? error.message : String(error) }
    }
    highest = seq
    newest = { slot, seq }
    return { ok: true, sequence: seq }
  }

  let running: Promise<void> | null = null
  let pending: { value: T, waiters: ((result: SnapshotSave) => void)[] } | null = null

  async function drain(): Promise<void> {
    while (pending) {
      const job = pending
      pending = null
      setStatus('saving')
      const result = await write(job.value)
      setStatus(result.ok ? (pending ? 'saving' : 'saved') : result.reason === 'locked' ? 'locked' : 'failed')
      for (const waiter of job.waiters)
        waiter(result)
    }
    running = null
  }

  return {
    load,
    save(value) {
      return new Promise((resolve) => {
        if (pending) {
          pending.value = value
          pending.waiters.push(resolve)
        }
        else {
          pending = { value, waiters: [resolve] }
        }
        running ??= drain()
      })
    },
    async reset() {
      await running
      await Promise.all(SLOTS.map(slot => storage.remove(slotKey(slot))))
      newest = null
      highest = 0
      locked = false
      loaded = true
      setStatus('idle')
    },
    status: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
