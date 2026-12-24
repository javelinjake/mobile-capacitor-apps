import type { Save } from '@ld/not-next-to-keith-core'
import type { SnapshotStorage, SnapshotStore } from '@ld/offline'
import { decodeSave, newSave } from '@ld/not-next-to-keith-core'
import { createSnapshotStore } from '@ld/offline'

export type SaveStatus = 'loading' | 'ready' | 'future' | 'corrupt'

export interface SaveView { status: SaveStatus, save: Save }

/**
 * The save on this device: two alternating copies with a checksum, so a write cut short leaves the last good one. A
 * save written by a newer build is never overwritten.
 */
export function createSaveStore(storage: SnapshotStorage): SnapshotStore<Save> {
  return createSnapshotStore<Save>({
    storage,
    key: 'save',
    decode: (raw) => {
      const decoded = decodeSave(raw)
      if (decoded.ok)
        return { ok: true, value: decoded.save }
      return { ok: false, reason: decoded.reason, detail: decoded.detail }
    },
  })
}

/** Holds the one save, tells the screens when it changes, and writes every change to the phone. */
export class SaveKeeper {
  private view: SaveView = { status: 'loading', save: newSave() }
  private readonly listeners = new Set<() => void>()
  private loading: Promise<void> | null = null

  constructor(private readonly store: SnapshotStore<Save>) {}

  getView = () => this.view

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Safe to call more than once: later calls wait for the first. */
  load(): Promise<void> {
    this.loading ??= this.read()
    return this.loading
  }

  /** Changes the save and writes it down. Does nothing until it has loaded, so a real save is never written over. */
  change(update: (save: Save) => Save) {
    if (this.view.status !== 'ready')
      return
    const next = update(this.view.save)
    if (next === this.view.save)
      return
    this.show({ status: 'ready', save: next })
    void this.store.save(next)
  }

  /** Throws the save away and starts again. Ask first. */
  async startAgain() {
    await this.store.reset()
    this.show({ status: 'ready', save: newSave() })
  }

  private async read() {
    const loaded = await this.store.load()
    if (loaded.kind === 'future' || loaded.kind === 'corrupt') {
      this.show({ status: loaded.kind, save: newSave() })
      return
    }
    this.show({ status: 'ready', save: loaded.kind === 'loaded' ? loaded.value : newSave() })
  }

  private show(view: SaveView) {
    this.view = view
    for (const listener of this.listeners)
      listener()
  }
}
