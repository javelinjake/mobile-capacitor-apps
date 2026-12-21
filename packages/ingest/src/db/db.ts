import { Pool } from 'pg'

export type Row = Record<string, unknown>

export interface Queryable {
  query: <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>
}

export interface Db extends Queryable {
  /** Runs `work` in one transaction: all of it lands or none of it. */
  transaction: <T>(work: (tx: Queryable) => Promise<T>) => Promise<T>
  close: () => Promise<void>
}

export function postgresDb(connectionString: string): Db {
  const pool = new Pool({ connectionString, max: 4 })
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows as T[],
    async transaction(work) {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await work({ query: async <T>(sql: string, params: unknown[] = []) => (await client.query(sql, params)).rows as T[] })
        await client.query('commit')
        return result
      }
      catch (error) {
        await client.query('rollback')
        throw error
      }
      finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}

/**
 * Runs `sql` once per batch of rows, with the batch as a JSON parameter `$1` to read with `jsonb_to_recordset`, so
 * tens of thousands of rows take a few round trips.
 */
export async function inBatches(db: Queryable, rows: object[], sql: string, params: unknown[] = [], size = 1000): Promise<void> {
  for (let at = 0; at < rows.length; at += size)
    await db.query(sql, [JSON.stringify(rows.slice(at, at + size)), ...params])
}
