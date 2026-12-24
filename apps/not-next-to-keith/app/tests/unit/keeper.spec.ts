import type { SnapshotStorage } from '@ld/offline'
import { newSave, SAVE_VERSION } from '@ld/not-next-to-keith-core'
import { createSnapshotStore } from '@ld/offline'
import { describe, expect, it } from 'vitest'
import { createSaveStore, SaveKeeper } from '@/lib/save/keeper'

/** Stands in for the phone's storage. */
function memoryStorage(): SnapshotStorage {
  const kept = new Map<string, string>()
  return {
    get: key => Promise.resolve(kept.get(key) ?? null),
    set: async (key, value) => void kept.set(key, value),
    remove: async key => void kept.delete(key),
  }
}

function openKeeper(storage = memoryStorage()) {
  return { storage, keeper: new SaveKeeper(createSaveStore(storage)) }
}

describe('keeping the save', () => {
  // Closing the app and opening it again must bring everything back.
  it('is still there the next time the game opens', async () => {
    const { storage, keeper } = openKeeper()
    await keeper.load()
    keeper.change(save => ({ ...save, streak: 12, noAds: true }))

    // Writing happens in the background, so look until it is there.
    await expect.poll(async () => {
      const { keeper: nextTime } = openKeeper(storage)
      await nextTime.load()
      return nextTime.getView().save
    }).toMatchObject({ streak: 12, noAds: true })
  })

  // A tap in the first moments must not write an empty save over a real one.
  it('ignores changes until it has loaded', () => {
    const { keeper } = openKeeper()
    keeper.change(save => ({ ...save, streak: 99 }))
    expect(keeper.getView()).toEqual({ status: 'loading', save: newSave() })
  })

  // Nothing redraws and nothing is written when nothing changed.
  it('tells nobody about a change that changes nothing', async () => {
    const { keeper } = openKeeper()
    await keeper.load()
    let told = 0
    keeper.subscribe(() => told++)
    keeper.change(save => save)
    expect(told).toBe(0)
  })

  // Somebody who goes back to an older version keeps what the newer one saved.
  it('leaves a save from a newer version alone', async () => {
    const storage = memoryStorage()
    const fromTheFuture = { ...newSave(), version: SAVE_VERSION + 1, streak: 40 }
    await createSnapshotStore<object>({ storage, key: 'save', decode: value => ({ ok: true, value: value as object }) }).save(fromTheFuture)

    const { keeper } = openKeeper(storage)
    await keeper.load()
    expect(keeper.getView().status).toBe('future')
    keeper.change(save => ({ ...save, streak: 1 }))
    expect(keeper.getView().status).toBe('future')
  })
})
