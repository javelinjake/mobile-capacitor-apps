import { existsSync } from 'node:fs'
import process from 'node:process'
import EmbeddedPostgres from 'embedded-postgres'
import { apiDatabases, readRegistry } from '../apps/lib/registry'
import { getRepoRoot } from '../lib/repo'
import { devDatabases } from './lib/databases'

/**
 * Local Postgres without Docker: `pnpm db:dev`. Same port, user and databases as tooling/cms/docker-compose.yaml,
 * so DATABASE_URI defaults work either way. Runs in the foreground; Ctrl+C stops it. Data lives in .data/postgres.
 *
 *   pnpm db:dev                 # start, creating every api's database and its *_test twin (tooling/apps/apps.config.json)
 *   pnpm db:dev -- app_a app_b  # also create these databases (and *_test twins)
 */
const port = Number(process.env.DB_PORT ?? 54330)
const repoRoot = getRepoRoot()
const databaseDir = `${repoRoot}/.data/postgres`
// The same list as init-databases.sql, so any api's integration tests run straight after `pnpm db:dev`.
const databases = devDatabases(apiDatabases(readRegistry(repoRoot)), process.argv.slice(2))

const server = new EmbeddedPostgres({
  databaseDir,
  user: 'payload',
  password: 'payload',
  port,
  persistent: true,
  onLog: () => {},
  onError: message => console.error(String(message)),
})

if (!existsSync(`${databaseDir}/PG_VERSION`))
  await server.initialise()

await server.start()

for (const name of databases) {
  try {
    await server.createDatabase(name)
    console.log(`Created database ${name}`)
  }
  catch {
    // Already exists.
  }
}

console.log(`Postgres is ready on postgres://payload:payload@127.0.0.1:${port}. Press Ctrl+C to stop.`)

async function stop() {
  await server.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
setInterval(() => {}, 1 << 30)
