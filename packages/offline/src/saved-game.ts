import type { SnapshotDecode, SnapshotStorage } from './snapshot-store'
import { createSnapshotStore } from './snapshot-store'

/** `future`: a newer build made the save, so it is left alone. `corrupt`: neither copy can be read. */
export type SavedGameStatus = 'loading' | 'ready' | 'future' | 'corrupt'

export interface SavedGameView<Save> { status: SavedGameStatus, save: Save }

export interface SavedGameOptions<Save> {
  storage: SnapshotStorage
  /** Where it is kept in the storage. `save` by default. */
  key?: string
  /** Checks what was read back. Say `future` for a save made by a newer build. */
  decode: (raw: unknown) => SnapshotDecode<Save>
  /** The save of somebody who has never played. */
  fresh: () => Save
}

export interface SavedGame<Save> {
  getView: () => SavedGameView<Save>
  subscribe: (listener: () => void) => () => void
  /** Safe to call more than once: later calls wait for the first. */
  load: () => Promise<void>
  /** Changes the save and writes it down. Does nothing until it has loaded, so a real save is never written over. */
  change: (update: (save: Save) => Save) => void
  /** Throws the save away and starts again. Ask first. */
  startAgain: () => Promise<void>
}

/**
 * The whole of a game that keeps everything on the device: one save, held in memory for the screens and written down
 * after every change. It is kept with `createSnapshotStore`, so a write cut short leaves the last good copy, and a save
 * from a newer build is never overwritten. `getView` and `subscribe` fit React's `useSyncExternalStore`.
 */
export function createSavedGame<Save>({ storage, key = 'save', decode, fresh }: SavedGameOptions<Save>): SavedGame<Save> {
  const store = createSnapshotStore<Save>({ storage, key, decode })
  const listeners = new Set<() => void>()
  let view: SavedGameView<Save> = { status: 'loading', save: fresh() }
  let loading: Promise<void> | null = null

  function show(next: SavedGameView<Save>) {
    view = next
    for (const listener of listeners)
      listener()
  }

  async function read() {
    const loaded = await store.load()
    if (loaded.kind === 'future' || loaded.kind === 'corrupt') {
      show({ status: loaded.kind, save: fresh() })
      return
    }
    show({ status: 'ready', save: loaded.kind === 'loaded' ? loaded.value : fresh() })
  }

  return {
    getView: () => view,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    load() {
      loading ??= read()
      return loading
    },
    change(update) {
      if (view.status !== 'ready')
        return
      const next = update(view.save)
      if (next === view.save)
        return
      show({ status: 'ready', save: next })
      void store.save(next)
    },
    async startAgain() {
      await store.reset()
      show({ status: 'ready', save: fresh() })
    },
  }
}
