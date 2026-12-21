import type { Db, Queryable } from './db'
import { PGlite } from '@electric-sql/pglite'

/**
 * A real Postgres in this process: empty and gone afterwards, or kept in `dataDir`. For tests, and for running a tool
 * with no server. One process at a time may hold a directory.
 */
export function liteDb(dataDir?: string): Db {
  const lite = new PGlite(dataDir)
  const queryable = (on: { query: PGlite['query'] }): Queryable => ({
    query: async <T>(sql: string, params: unknown[] = []) => (await on.query<T>(sql, params)).rows,
  })
  return {
    ...queryable(lite),
    transaction: work => lite.transaction(tx => work(queryable(tx))) as Promise<never>,
    close: () => lite.close(),
  }
}
