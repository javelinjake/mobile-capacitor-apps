import type { Db } from './db'

export interface Migration {
  /** Unique and never renamed: what has run is remembered by it. */
  id: string
  statements: string[]
}

/** Applies, in order, every migration not yet recorded in `pipeline.migrations`. Safe to run again. */
export async function migrate(db: Db, migrations: Migration[]): Promise<string[]> {
  await db.query('create schema if not exists pipeline')
  await db.query('create table if not exists pipeline.migrations (id text primary key, applied_at timestamptz not null default now())')
  const done = new Set((await db.query<{ id: string }>('select id from pipeline.migrations')).map(row => row.id))
  const applied: string[] = []
  for (const migration of migrations) {
    if (done.has(migration.id))
      continue
    await db.transaction(async (tx) => {
      for (const statement of migration.statements)
        await tx.query(statement)
      await tx.query('insert into pipeline.migrations (id) values ($1)', [migration.id])
    })
    applied.push(migration.id)
  }
  return applied
}
