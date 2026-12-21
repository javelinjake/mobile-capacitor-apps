import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { command } from './lib/sports'

// `pnpm pipeline <sport> <command>` and `pnpm studio <sport>`: the question pipeline and Studio for one sport.
const [tool, ...args] = process.argv.slice(2).filter(arg => arg !== '--')
if (tool !== 'pipeline' && tool !== 'studio')
  throw new Error('run.ts takes pipeline or studio.')
const root = fileURLToPath(new URL('../../', import.meta.url))
const found = command(root, tool, args)
if ('error' in found) {
  console.error(found.error)
  process.exit(1)
}
process.exit(spawnSync('pnpm', found.args, { cwd: root, stdio: 'inherit' }).status ?? 1)
