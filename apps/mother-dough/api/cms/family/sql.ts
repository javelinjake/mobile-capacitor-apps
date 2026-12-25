import type { sql } from '@payloadcms/db-postgres'
import type { PayloadRequest } from 'payload'

interface Db { execute: <Row>(query: ReturnType<typeof sql>) => Promise<{ rows: Row[] }> }

/** Runs a question Payload's own API would need many of, in the request's transaction if it is in one. */
export async function ask<Row>(req: PayloadRequest, query: ReturnType<typeof sql>): Promise<Row[]> {
  const adapter = req.payload.db as unknown as { drizzle: Db, sessions: Record<string, { db: Db } | undefined> }
  const transaction = req.transactionID ? adapter.sessions[String(await req.transactionID)]?.db : undefined
  return (await (transaction ?? adapter.drizzle).execute<Row>(query)).rows
}
