import type { SnapshotDecode, SnapshotStorage } from './snapshot-store'
import { createSnapshotStore } from './snapshot-store'

/**
 * `loading`: not read yet. `ready`: use it. `future`: a newer build wrote it, so it is left alone until the app is
 * updated. `corrupt`: neither copy can be read, and only `startAgain` gets past it.
 */
export type SaveKeeperStatus = 'loading' | 'ready' | 'future' | 'corrupt'

export interface SaveView<T> { status: SaveKeeperStatus, save: T }

export interface SaveKeeperOptions<T> {
  storage: SnapshotStorage
  /** Where it is kept. The copy of a save that could not be read goes to `<key>.unreadable`. */
  key: string
  decode: (raw: unknown) => SnapshotDecode<T>
  /** A new, empty save. */
  fresh: () => T
}

export interface SaveKeeper<T> {
  /** What there is now. The same object until something changes, for `useSyncExternalStore`. */
  getView: () => SaveView<T>
  subscribe: (listener: () => void) => () => void
  /** Reads the save. Safe to call more than once: later calls wait for the first. */
  load: () => Promise<void>
  /** Changes the save, tells the screens at once, and writes it down. Ignored until it has loaded. */
  change: (update: (save: T) => T) => void
  /** Puts the unreadable copies aside and starts with a new save. Ask first. */
  startAgain: () => Promise<void>
}

/**
 * Holds one save for an app that has no server: a game's progress, say. Screens read it from memory, and every change
 * is written to the device straight away, because phones close apps without warning. It is kept in a snapshot store, so
 * a write cut short leaves the last good copy.
 */
export function createSaveKeeper<T>({ storage, key, decode, fresh }: SaveKeeperOptions<T>): SaveKeeper<T> {
  const store = createSnapshotStore<T>({ storage, key, decode })
  const listeners = new Set<() => void>()
  let view: SaveView<T> = { status: 'loading', save: fresh() }
  let loading: Promise<void> | null = null

  function show(next: SaveView<T>) {
    view = next
    for (const listener of listeners)
      listener()
  }

  async function read() {
    const loaded = await store.load()
    if (loaded.kind === 'future' || loaded.kind === 'corrupt')
      show({ status: loaded.kind, save: fresh() })
    else
      show({ status: 'ready', save: loaded.kind === 'loaded' ? loaded.value : fresh() })
  }

  /** Kept in case somebody writes in: an unreadable save can often still be mended by hand. */
  async function putAside() {
    const copies = await Promise.all(['a', 'b'].map(slot => storage.get(`${key}.${slot}`)))
    await storage.set(`${key}.unreadable`, JSON.stringify(copies))
  }

  return {
    getView: () => view,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    load: () => {
      loading ??= read()
      return loading
    },
    change: (update) => {
      if (view.status !== 'ready')
        return
      const save = update(view.save)
      if (save === view.save)
        return
      show({ status: 'ready', save })
      void store.save(save)
    },
    startAgain: async () => {
      if (view.status === 'corrupt')
        await putAside().catch(() => {})
      await store.reset()
      show({ status: 'ready', save: fresh() })
    },
  }
}
