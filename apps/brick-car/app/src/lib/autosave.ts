import type { CarDocument } from '@ld/brick-car-core'

export type SaveState = 'saved' | 'saving' | 'error'

export interface Autosave {
  /** The car changed: save it a moment from now. */
  change: (car: CarDocument) => void
  /**
   * Save the newest car now, after any save already running, and resolve once it is on disk. Rejects when it could
   * not be saved, so a screen can ask before leaving.
   */
  flush: () => Promise<void>
}

/**
 * The builder's autosave. It saves a moment after the last edit, one write at a time, and decides what is saved by
 * comparing revisions: whatever is newest when a write ends is written next, so an edit made during a save is never
 * lost behind a "Saved".
 */
export function createAutosave(options: {
  save: (car: CarDocument) => Promise<void>
  onState: (state: SaveState) => void
  /** The revision already on disk (the car as it was loaded). */
  savedRevision: string | null
  delayMs?: number
}): Autosave {
  const { save, onState, delayMs = 500 } = options
  let saved = options.savedRevision
  let latest: CarDocument | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let running: Promise<void> | null = null

  const dirty = () => latest !== null && latest.revisionId !== saved

  /** Resolves once no write is running. A write that ends may already have started the next, so it looks again. */
  async function idle(): Promise<void> {
    const current = running
    if (!current)
      return
    await current.catch(() => {})
    return idle()
  }

  async function flush(): Promise<void> {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    // One write at a time. Whoever finds the store free next writes the newest car (at once when nothing is running).
    if (running)
      await idle()
    const car = latest
    if (!car || car.revisionId === saved) {
      onState('saved')
      return
    }
    const write = save(car).then(() => {
      saved = car.revisionId
    })
    const tracked = write.finally(() => {
      if (running === tracked)
        running = null
    })
    running = tracked
    try {
      await tracked
    }
    catch (error) {
      onState('error')
      throw error
    }
    // The player may have edited again while that was being written.
    if (dirty())
      return flush()
    onState('saved')
  }

  return {
    change(car) {
      latest = car
      if (!dirty()) {
        // Back to what is on disk (an undo, say). A write or a timer still going will report for itself.
        if (!running && timer === null)
          onState('saved')
        return
      }
      onState('saving')
      if (timer !== null)
        clearTimeout(timer)
      timer = setTimeout(() => {
        timer = null
        // A failure is shown through onState; the next edit or a retry tries again.
        flush().catch(() => {})
      }, delayMs)
    },
    flush,
  }
}
