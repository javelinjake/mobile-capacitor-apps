import { createStore, get, update } from 'idb-keyval'

export interface AtomicStorage {
  read: (key: string) => Promise<unknown>
  change: <T>(key: string, transform: (previous: unknown) => T) => Promise<T>
}

/**
 * Read and replace one record inside a single IndexedDB transaction. Resolves only after commit.
 * Unlike a disposable query cache, durable user data must fail visibly when IndexedDB is unavailable.
 */
export function createAtomicIdbStorage(dbName: string, storeName: string): AtomicStorage {
  const store = createStore(dbName, storeName)

  return {
    read: async key => get(key, store),
    change: async (key, transform) => {
      let result: ReturnType<typeof transform>
      await update(key, (previous) => {
        result = transform(previous)
        return result
      }, store)
      return result!
    },
  }
}
