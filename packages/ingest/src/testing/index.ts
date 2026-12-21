import { liteDb } from '../db/lite'

/** A real Postgres in this process, empty. For tests. */
export const memoryDb = () => liteDb()
