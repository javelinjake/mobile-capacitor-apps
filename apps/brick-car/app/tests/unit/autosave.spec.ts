import type { CarDocument } from '@ld/brick-car-core'
import type { SaveState } from '@/lib/autosave'
import { createStarter } from '@ld/brick-car-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutosave } from '@/lib/autosave'

const base = createStarter('racer', 0, () => 0.25)
const revision = (n: number): CarDocument => ({ ...base, revisionId: `rev_${n}`, name: `Car ${n}` })

/** A store whose writes finish only when the test says so, to put an edit in the middle of a save. */
function slowStore() {
  const written: string[] = []
  const pending: Array<{ car: CarDocument, finish: (ok: boolean) => void }> = []
  const save = (car: CarDocument) => new Promise<void>((resolve, reject) => {
    pending.push({
      car,
      finish: (ok) => {
        if (ok) {
          written.push(car.revisionId)
          resolve()
        }
        else {
          reject(new Error('QuotaExceededError'))
        }
      },
    })
  })
  return { written, pending, save }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('builder autosave', () => {
  it('an edit made while a save is running is saved too, and "Saved" waits for it', async () => {
    const store = slowStore()
    const states: SaveState[] = []
    const autosave = createAutosave({ save: store.save, onState: state => states.push(state), savedRevision: 'rev_0' })
    autosave.change(revision(1))
    await vi.advanceTimersByTimeAsync(500)
    expect(store.pending.map(write => write.car.revisionId)).toEqual(['rev_1'])
    // The player edits again while rev_1 is still being written.
    autosave.change(revision(2))
    store.pending[0]!.finish(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(states.at(-1)).toBe('saving')
    await vi.advanceTimersByTimeAsync(500)
    expect(store.pending.map(write => write.car.revisionId)).toEqual(['rev_1', 'rev_2'])
    store.pending[1]!.finish(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(store.written).toEqual(['rev_1', 'rev_2'])
    expect(states.at(-1)).toBe('saved')
  })

  it('flush saves the newest car at once and waits for it, without a second copy of one already saved', async () => {
    const save = vi.fn(async (_car: CarDocument) => {})
    const autosave = createAutosave({ save, onState: () => {}, savedRevision: 'rev_0' })
    autosave.change(revision(1))
    await autosave.flush()
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1000)
    await autosave.flush()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('the car as it was loaded is not saved again', async () => {
    const save = vi.fn(async (_car: CarDocument) => {})
    const autosave = createAutosave({ save, onState: () => {}, savedRevision: 'rev_0' })
    autosave.change(revision(0))
    await vi.advanceTimersByTimeAsync(1000)
    await autosave.flush()
    expect(save).not.toHaveBeenCalled()
  })

  it('a failed save says so, flush rejects so leaving can ask first, and a retry saves it', async () => {
    let full = true
    const save = vi.fn(async (_car: CarDocument) => {
      if (full)
        throw new Error('QuotaExceededError')
    })
    const states: SaveState[] = []
    const autosave = createAutosave({ save, onState: state => states.push(state), savedRevision: 'rev_0' })
    autosave.change(revision(1))
    await expect(autosave.flush()).rejects.toThrow()
    expect(states.at(-1)).toBe('error')
    full = false
    await autosave.flush()
    expect(states.at(-1)).toBe('saved')
  })

  it('undo back to the saved car still saves it if a newer one was written in between', async () => {
    const store = slowStore()
    const autosave = createAutosave({ save: store.save, onState: () => {}, savedRevision: 'rev_0' })
    autosave.change(revision(1))
    const first = autosave.flush()
    autosave.change(revision(0))
    store.pending[0]!.finish(true)
    await vi.advanceTimersByTimeAsync(0)
    // rev_1 is on disk now, so rev_0 (the undo) has to be written over it.
    expect(store.pending.map(write => write.car.revisionId)).toEqual(['rev_1', 'rev_0'])
    store.pending[1]!.finish(true)
    await first
    expect(store.written).toEqual(['rev_1', 'rev_0'])
  })
})
