import type { SnapshotDecode, SnapshotStorage } from '../src'
import { describe, expect, it } from 'vitest'
import { checksum, createSnapshotStore } from '../src'

interface Save { schema: number, coins: number }

function memory() {
  const map = new Map<string, string>()
  let failNext = false
  const storage: SnapshotStorage = {
    get: async key => map.get(key) ?? null,
    set: async (key, value) => {
      if (failNext) {
        failNext = false
        map.set(key, value.slice(0, 10))
        throw new Error('disk full')
      }
      map.set(key, value)
    },
    remove: async (key) => {
      map.delete(key)
    },
  }
  const failOnce = () => {
    failNext = true
  }
  return { map, storage, failOnce }
}

function decode(raw: unknown): SnapshotDecode<Save> {
  const save = raw as Save
  if (save?.schema > 1)
    return { ok: false, reason: 'future' }
  return typeof save?.coins === 'number' ? { ok: true, value: save } : { ok: false, reason: 'invalid', detail: 'no coins' }
}

const open = (storage: SnapshotStorage) => createSnapshotStore<Save>({ storage, key: 'game', decode })

describe('createSnapshotStore', () => {
  it('starts empty, then alternates slots and loads the newest', async () => {
    const { map, storage } = memory()
    const store = open(storage)
    expect(await store.load()).toEqual({ kind: 'empty' })
    expect(await store.save({ schema: 1, coins: 1 })).toEqual({ ok: true, sequence: 1 })
    expect(await store.save({ schema: 1, coins: 2 })).toEqual({ ok: true, sequence: 2 })
    expect([...map.keys()].sort()).toEqual(['game.a', 'game.b'])
    expect(await open(storage).load()).toEqual({ kind: 'loaded', value: { schema: 1, coins: 2 }, sequence: 2, fellBack: false })
  })

  it('falls back to the other slot when the newest is damaged', async () => {
    const { map, storage } = memory()
    const store = open(storage)
    await store.save({ schema: 1, coins: 1 })
    await store.save({ schema: 1, coins: 2 })
    map.set('game.b', map.get('game.b')!.replace('"coins":2', '"coins":9'))
    const reopened = open(storage)
    expect(await reopened.load()).toEqual({ kind: 'loaded', value: { schema: 1, coins: 1 }, sequence: 1, fellBack: true })
    expect(await reopened.save({ schema: 1, coins: 3 })).toEqual({ ok: true, sequence: 3 })
    expect(await open(storage).load()).toMatchObject({ kind: 'loaded', value: { coins: 3 } })
  })

  it('keeps the last good save when a write fails part way', async () => {
    const { storage, failOnce } = memory()
    const store = open(storage)
    await store.save({ schema: 1, coins: 1 })
    failOnce()
    expect(await store.save({ schema: 1, coins: 2 })).toMatchObject({ ok: false, reason: 'failed' })
    expect(store.status()).toBe('failed')
    expect(await open(storage).load()).toMatchObject({ kind: 'loaded', value: { coins: 1 }, fellBack: true })
    expect(await store.save({ schema: 1, coins: 3 })).toEqual({ ok: true, sequence: 3 })
    expect(await open(storage).load()).toMatchObject({ kind: 'loaded', value: { coins: 3 }, fellBack: false })
  })

  it('never overwrites a save from a newer build', async () => {
    const { map, storage } = memory()
    const payload = { schema: 2, coins: 50 }
    map.set('game.a', JSON.stringify({ v: 1, seq: 7, sum: checksum(JSON.stringify(payload)), payload }))
    const store = open(storage)
    expect(await store.load()).toEqual({ kind: 'future' })
    expect(await store.save({ schema: 1, coins: 0 })).toEqual({ ok: false, reason: 'locked' })
    expect(map.size).toBe(1)
    expect(store.status()).toBe('locked')
  })

  it('refuses to save over unreadable saves until reset', async () => {
    const { map, storage } = memory()
    map.set('game.a', '{"v":1,"seq":1')
    map.set('game.b', JSON.stringify({ v: 1, seq: 2, sum: checksum('{}'), payload: {} }))
    const store = open(storage)
    expect(await store.load()).toEqual({ kind: 'corrupt', detail: ['b: no coins', 'a: not JSON'] })
    expect(await store.save({ schema: 1, coins: 1 })).toEqual({ ok: false, reason: 'locked' })
    await store.reset()
    expect(map.size).toBe(0)
    expect(await store.save({ schema: 1, coins: 1 })).toEqual({ ok: true, sequence: 1 })
  })

  it('writes one at a time, and only the latest of the saves asked for meanwhile', async () => {
    const { storage } = memory()
    const writes: string[] = []
    const slow: SnapshotStorage = {
      ...storage,
      set: async (key, value) => {
        writes.push(value)
        await new Promise(resolve => setTimeout(resolve, 5))
        await storage.set(key, value)
      },
    }
    const store = open(slow)
    await store.load()
    const statuses: string[] = []
    store.subscribe(status => statuses.push(status))
    const results = await Promise.all([1, 2, 3, 4].map(coins => store.save({ schema: 1, coins })))
    expect(writes).toHaveLength(2)
    expect(results.map(result => result.ok && result.sequence)).toEqual([1, 2, 2, 2])
    expect(await open(storage).load()).toMatchObject({ value: { coins: 4 } })
    expect(statuses).toEqual(['saving', 'saved'])
  })
})
