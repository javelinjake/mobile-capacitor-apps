import type { Db, LanguageModel, Registry, StepContext } from '@ld/ingest'
import type { FeeConfig } from './config'
import type { SportPack } from './pack'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildRegistry, ingestMigrations, liteDb, migrate, modelFromEnv, postgresDb } from '@ld/ingest'
import { wikimediaHttp } from '@ld/ingest/wikipedia'
import { holdLock } from './db/lock'
import { feeMigrations } from './db/migrations'
import { loadAdapters } from './sources'

/** What every step gets: the database, the sport's numbers, and the sport itself. */
export type FeeContext = StepContext<FeeConfig> & { pack: SportPack }

export type FullContext = FeeContext & { registry: Registry, domain: SportPack['domain'], ai: LanguageModel | null }

export const migrations = [...ingestMigrations, ...feeMigrations]

export const migrateAll = (db: Db) => migrate(db, migrations)

export interface Opened {
  db: Db
  /** Where it is, for a message. Never the password. */
  where: string
}

/**
 * The database `PIPELINE_DATABASE_URL` names, or one kept in a folder with no server to run: `.data/`, or the folder
 * `PIPELINE_DATA_DIR` names (a copy, for trying things). A local one is locked to this process while it is open.
 */
export function openDb(pack: SportPack, env: Record<string, string | undefined>, label = 'a pipeline command'): Opened {
  const url = env.PIPELINE_DATABASE_URL
  if (url)
    return { db: postgresDb(url), where: `Postgres at ${new URL(url).host}` }
  const dir = env.PIPELINE_DATA_DIR ? resolve(env.PIPELINE_DATA_DIR) : pack.dirs.data
  mkdirSync(dir, { recursive: true })
  const release = holdLock(join(dir, 'db.lock'), label)
  let db: Db
  try {
    db = liteDb(join(dir, 'db'))
  }
  catch (error) {
    release()
    throw error
  }
  const where = env.PIPELINE_DATA_DIR ? `the local database in ${dir}` : `${pack.id}'s local database in ${dir} (set PIPELINE_DATABASE_URL to use a server)`
  return { db: { ...db, close: async () => {
    try {
      await db.close()
    }
    finally {
      release()
    }
  } }, where }
}

/** A context for one sport. `config` replaces the sport's numbers (tests use their own). */
export async function createContext(options: { pack: SportPack, db: Db, env: Record<string, string | undefined>, log: (line: string) => void, ai?: boolean, config?: FeeConfig }): Promise<FullContext> {
  const { pack } = options
  const used = options.config ?? pack.config
  const { env, log } = options
  const adapters = await loadAdapters({ config: used, pack, env, log, now: new Date(), wikimedia: wikimediaHttp(env, log) })
  return { db: options.db, pack, config: used, log, registry: buildRegistry(adapters, used, env), domain: pack.domain, ai: options.ai === false ? null : modelFromEnv(env) }
}
