import type { SnapshotDecode, SnapshotStorage } from '../src'
import { describe, expect, it } from 'vitest'
import { createSavedGame, createSnapshotStore } from '../src'

interface Save { format: number, coins: number }

const FRESH: Save = { format: 1, coins: 0 }

/** Stands in for the phone's storage. */
function memoryStorage(): SnapshotStorage {
  const kept = new Map<string, string>()
  return {
    get: async key => kept.get(key) ?? null,
    set: async (key, value) => void kept.set(key, value),
    remove: async key => void kept.delete(key),
  }
}

function decode(raw: unknown): SnapshotDecode<Save> {
  const save = raw as Save
  if (save.format > FRESH.format)
    return { ok: false, reason: 'future' }
  return typeof save.coins === 'number' ? { ok: true, value: save } : { ok: false, reason: 'invalid' }
}

const openGame = (storage = memoryStorage()) => createSavedGame<Save>({ storage, decode, fresh: () => FRESH })

/** Puts something in storage that this build did not write. */
async function storageHolding(value: object): Promise<SnapshotStorage> {
  const storage = memoryStorage()
  await createSnapshotStore<object>({ storage, key: 'save', decode: raw => ({ ok: true, value: raw as object }) }).save(value)
  return storage
}

describe('createSavedGame', () => {
  it('is still there the next time the game opens', async () => {
    const storage = memoryStorage()
    const game = openGame(storage)
    await game.load()
    game.change(save => ({ ...save, coins: 12 }))

    // Writing happens in the background, so look until it is there.
    await expect.poll(async () => {
      const nextTime = openGame(storage)
      await nextTime.load()
      return nextTime.getView()
    }).toEqual({ status: 'ready', save: { format: 1, coins: 12 } })
  })

  it('ignores changes until it has loaded, so an empty save is never written over a real one', () => {
    const game = openGame()
    game.change(save => ({ ...save, coins: 99 }))
    expect(game.getView()).toEqual({ status: 'loading', save: FRESH })
  })

  it('tells its listeners about a change, and says nothing when nothing changed', async () => {
    const game = openGame()
    await game.load()
    let told = 0
    const stop = game.subscribe(() => told++)
    game.change(save => save)
    expect(told).toBe(0)
    game.change(save => ({ ...save, coins: 1 }))
    expect(told).toBe(1)
    stop()
    game.change(save => ({ ...save, coins: 2 }))
    expect(told).toBe(1)
  })

  it('leaves a save from a newer build alone', async () => {
    const game = openGame(await storageHolding({ format: 2, coins: 40 }))
    await game.load()
    expect(game.getView().status).toBe('future')
    game.change(save => ({ ...save, coins: 1 }))
    expect(game.getView()).toEqual({ status: 'future', save: FRESH })
  })

  it('starts again when the save cannot be read, but only when asked', async () => {
    const game = openGame(await storageHolding({ format: 1, coins: 'lots' }))
    await game.load()
    expect(game.getView().status).toBe('corrupt')
    await game.startAgain()
    game.change(save => ({ ...save, coins: 3 }))
    expect(game.getView()).toEqual({ status: 'ready', save: { format: 1, coins: 3 } })
  })
})
