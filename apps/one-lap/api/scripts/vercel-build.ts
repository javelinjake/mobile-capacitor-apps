import { spawnSync } from 'node:child_process'
import process from 'node:process'

// Vercel build command: migrate, make sure the first administrator exists, load the tracks, then build.
// Data steps run with the build-phase flag so they do not need production email credentials.
const databaseConfigured = Boolean(
  process.env.DATABASE_URI_MIGRATION
  || process.env.DATABASE_URL_UNPOOLED
  || process.env.DATABASE_URI
  || process.env.DATABASE_URL,
)

function run(args: string[], extraEnv: Record<string, string> = {}) {
  const result = spawnSync('pnpm', ['exec', ...args], {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  })
  if (result.status !== 0)
    process.exit(result.status ?? 1)
}

const dataEnv = { NEXT_PHASE: 'phase-production-build' }

if (!databaseConfigured) {
  console.error('No database configured. Add the Neon integration (DATABASE_URL) to this project before deploying.')
  process.exit(1)
}

console.log('Running migrations')
run(['tsx', 'scripts/with-migration-uri.ts', 'migrate'], dataEnv)

if (process.env.PAYLOAD_ADMIN_EMAIL && process.env.PAYLOAD_ADMIN_PASSWORD) {
  console.log('Ensuring the first administrator exists')
  run(['tsx', 'scripts/cms-bootstrap-admin.ts', '--if-empty'], dataEnv)
}
else if (process.env.VERCEL_ENV === 'production') {
  // Without an administrator, the first account to sign up (a guest, where guests are on) would become one.
  console.log('Checking an administrator exists')
  run(['tsx', 'scripts/cms-bootstrap-admin.ts', '--check'], dataEnv)
}
else {
  console.warn('PAYLOAD_ADMIN_EMAIL and PAYLOAD_ADMIN_PASSWORD are not set. On an empty database the first account to sign up becomes the administrator.')
}

// Every season's tracks, and the levels. It adds new ones, and fails the build rather than change a track people have already raced.
console.log('Loading the tracks')
run(['tsx', 'scripts/import-tracks.ts'], dataEnv)

run(['next', 'build'])
