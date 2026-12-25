import type { SnapshotStorage } from '@ld/offline'
import { rooms, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createGameStore, newGame } from '@/game/store'

/** The phone's storage, that a test can look inside and break. */
function phoneWith(kept: Record<string, string> = {}) {
  const held = new Map(Object.entries(kept))
  const storage: SnapshotStorage = {
    get: async key => held.get(key) ?? null,
    set: async (key, value) => void held.set(key, value),
    remove: async key => void held.delete(key),
  }
  return { held, store: () => createGameStore(village, storage) }
}

describe('your village on the phone', () => {
  it('comes back as you left it, on the tile where you stood', async () => {
    // 1. Set up: a game with a job in it, stored in the garden
    const { store } = phoneWith()
    const game = newGame(3)
    const kept = { ...game, save: { ...game.save, cash: 41, asked: ['gate-handle'] }, here: { room: 'garden', at: { x: 13, y: 9 }, facing: 'left' }, following: 'gate-handle', played: 90 } as const
    await store().save({ ...kept, save: { ...kept.save, asked: [...kept.save.asked] } })

    // 2. Do one thing: open the app again
    const found = await store().load()

    // 3. Check: all of it
    expect(found).toMatchObject({ kind: 'loaded', value: { here: kept.here, following: 'gate-handle', played: 90 } })
    expect(found.kind === 'loaded' && found.value.save).toMatchObject({ cash: 41, asked: ['gate-handle'] })
  })

  it('puts you beside your bed if something stands on your tile now', async () => {
    // 1. Set up: stored on top of the bed, as an older map might have let you
    const { store } = phoneWith()
    await store().save({ ...newGame(3), here: { room: 'bedroom', at: { x: 0, y: 0 }, facing: 'down' } })

    // 2. Do one thing: open the app again
    const found = await store().load()

    // 3. Check: where a new game starts
    expect(found.kind === 'loaded' && found.value.here).toEqual({ room: 'bedroom', ...rooms.bedroom.entrances.start })
  })

  it('never puts you back on a tram that has gone', async () => {
    // 1. Set up: stored on the tram, by a phone that ran flat
    const { store } = phoneWith()
    await store().save({ ...newGame(3), here: { room: 'tram', at: { x: 5, y: 1 }, facing: 'up' } })

    // 2. Do one thing: open the app again
    const found = await store().load()

    // 3. Check: a room with a way out of it
    expect(found.kind === 'loaded' && found.value.here.room).toBe('bedroom')
  })

  it('falls back to the copy before when the phone died half way through storing', async () => {
    // 1. Set up: stored twice, and the second copy cut short
    const { held, store } = phoneWith()
    const first = store()
    await first.save({ ...newGame(3), played: 1 })
    const before = new Map(held)
    await first.save({ ...newGame(3), played: 2 })
    const [newest] = [...held].find(([key, value]) => before.get(key) !== value)!
    held.set(newest, held.get(newest)!.slice(0, 40))

    // 2. Do one thing: open the app again
    const found = await store().load()

    // 3. Check: a minute ago, and not nothing
    expect(found.kind === 'loaded' && found.value.played).toBe(1)
  })
})
