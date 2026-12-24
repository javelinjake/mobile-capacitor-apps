import type { SnapshotDecode } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { createSaveKeeper } from '../src'

interface Save { version: number, coins: number }

function decode(raw: unknown): SnapshotDecode<Save> {
  const save = raw as Save
  if (save?.version > 1)
    return { ok: false, reason: 'future' }
  return typeof save?.coins === 'number' ? { ok: true, value: save } : { ok: false, reason: 'invalid' }
}

function phone(contents: Record<string, string> = {}) {
  const map = new Map(Object.entries(contents))
  const storage = {
    get: async (key: string) => map.get(key) ?? null,
    set: async (key: string, value: string) => void map.set(key, value),
    remove: async (key: string) => void map.delete(key),
  }
  return { map, open: () => createSaveKeeper<Save>({ storage, key: 'game', decode, fresh: () => ({ version: 1, coins: 0 }) }) }
}

const addCoin = (save: Save) => ({ ...save, coins: save.coins + 1 })

describe('createSaveKeeper', () => {
  it('starts with a new save, writes every change down, and finds it next time', async () => {
    const { open } = phone()
    const first = open()
    await first.load()
    first.change(addCoin)
    first.change(addCoin)
    expect(first.getView()).toEqual({ status: 'ready', save: { version: 1, coins: 2 } })

    await vi.waitFor(async () => {
      const second = open()
      await second.load()
      expect(second.getView().save.coins).toBe(2)
    })
  })

  it('changes nothing until it has loaded, so a real save is never written over', async () => {
    const { map, open } = phone()
    const keeper = open()
    keeper.change(addCoin)

    expect(keeper.getView()).toEqual({ status: 'loading', save: { version: 1, coins: 0 } })
    expect(map.size).toBe(0)
  })

  it('tells the screens about a change, and not about one that changed nothing', async () => {
    const keeper = phone().open()
    await keeper.load()
    const listener = vi.fn()
    const stop = keeper.subscribe(listener)

    keeper.change(save => save)
    expect(listener).not.toHaveBeenCalled()
    keeper.change(addCoin)
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    keeper.change(addCoin)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('keeps a copy of a save it cannot read, then starts fresh when asked', async () => {
    const { map, open } = phone({ 'game.a': 'half a sa' })
    const keeper = open()
    await keeper.load()
    expect(keeper.getView().status).toBe('corrupt')

    await keeper.startAgain()
    expect(keeper.getView()).toEqual({ status: 'ready', save: { version: 1, coins: 0 } })
    expect(map.get('game.unreadable')).toContain('half a sa')
    keeper.change(addCoin)
    await vi.waitFor(() => expect([...map.keys()]).toContain('game.a'))
  })

  it('leaves a save from a newer build alone', async () => {
    const { map, open } = phone()
    const writer = createSaveKeeper<Save>({
      storage: { get: async key => map.get(key) ?? null, set: async (key, value) => void map.set(key, value), remove: async key => void map.delete(key) },
      key: 'game',
      decode: raw => ({ ok: true, value: raw as Save }),
      fresh: () => ({ version: 2, coins: 9 }),
    })
    await writer.load()
    writer.change(addCoin)
    await vi.waitFor(() => expect(map.size).toBe(1))
    const before = new Map(map)

    const keeper = open()
    await keeper.load()
    expect(keeper.getView().status).toBe('future')
    keeper.change(addCoin)
    expect(map).toEqual(before)
  })
})
