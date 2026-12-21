import { describe, expect, it, vi } from 'vitest'
import { createAtomicIdbStorage } from '../src/atomic-storage'

const mocks = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn(), store: vi.fn() }))
vi.mock('idb-keyval', () => ({
  createStore: () => mocks.store,
  get: mocks.get,
  update: mocks.update,
}))

describe('atomic IndexedDB storage', () => {
  it('waits for the actual transaction to commit before returning the new value', async () => {
    let finish!: () => void
    mocks.update.mockImplementation((key, transform, store) => {
      expect(key).toBe('draft')
      expect(store).toBe(mocks.store)
      expect(transform({ count: 1 })).toEqual({ count: 2 })
      return new Promise<void>((resolve) => {
        finish = resolve
      })
    })
    const storage = createAtomicIdbStorage('gym', 'workouts')
    const result = storage.change('draft', previous => ({ count: (previous as { count: number }).count + 1 }))
    let done = false
    void result.then(() => {
      done = true
    })
    await Promise.resolve()
    expect(done).toBe(false)
    finish()
    expect(await result).toEqual({ count: 2 })
  })

  it('propagates read and write failures without a volatile fallback', async () => {
    mocks.get.mockRejectedValueOnce(new Error('Unavailable'))
    mocks.update.mockImplementationOnce((_key, transform) => {
      transform(undefined)
      return Promise.reject(new Error('QuotaExceededError'))
    })
    const storage = createAtomicIdbStorage('gym', 'workouts')
    await expect(storage.read('draft')).rejects.toThrow('Unavailable')
    await expect(storage.change('draft', () => ({ count: 1 }))).rejects.toThrow('QuotaExceededError')
  })
})
