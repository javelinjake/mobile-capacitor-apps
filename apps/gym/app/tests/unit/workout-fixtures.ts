import type { AtomicStorage } from '@ld/offline'
import { createWorkoutRepository } from '@/lib/workout/repository'

export function fixture() {
  let raw: unknown
  let queue: Promise<unknown> = Promise.resolve()
  let rejectNext = false
  let id = 0
  let time = 1_798_000_000_000

  const storage: AtomicStorage = {
    read: async () => structuredClone(raw),
    change: (key, transform) => {
      if (key !== 'active-workout')
        throw new Error('Unexpected storage key')
      const result = queue.then(() => {
        const value = transform(structuredClone(raw))
        if (rejectNext) {
          rejectNext = false
          throw new Error('QuotaExceededError')
        }
        raw = structuredClone(value)
        return value
      })
      queue = result.catch(() => {})
      return result
    },
  }

  return {
    storage,
    repository: () => createWorkoutRepository(storage, { id: () => `id-${++id}`, now: () => time }),
    advance: (ms: number) => { time += ms },
    failNext: () => { rejectNext = true },
    seed: (value: unknown) => { raw = structuredClone(value) },
    raw: () => structuredClone(raw),
  }
}
