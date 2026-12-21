import type { EditionOptions } from './lib/edition'
import { execSync } from 'node:child_process'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { getRepoRoot } from '../lib/repo'
import { folderOf, planEdition, readGlyph, writeEdition } from './lib/edition'

/**
 * A new Undisclosed Fee sport: its app, api, brand, content and plug-in, made from the rugby edition, and registered
 * everywhere the game and the tooling look for a sport.
 *
 *   pnpm create:edition --sport cricket --accent "#7FDBFF" --write
 *
 * It only prints what it would do until you add --write.
 */
const USAGE = `Usage: pnpm create:edition --sport <id> --accent <#rrggbb> [options] [--write]

  --sport        Lower case, no spaces: cricket. Names the folder (apps/undisclosed-fee-<id>), packages and databases
  --accent       The logo bar and the app's highlight colour. Light enough for the logo's ink (#0E0E0E) to read on it,
                 and not another sport's
  --name         The app's name. Default: "Undisclosed Fee: <Sport>"
  --label        The sport in words. Default: the part of the name after the colon
  --glyph        The ball, as SVG path data on a 100 x 100 grid ("M10 50A40 40 0 1 0 90 50Z"), or an .svg file whose
                 paths are the ball (a path with a fill is solid). Default: a plain ball. Strokes, not emoji: the
                 logo draws it in the accent
  --rotate       Degrees to turn the glyph, as rugby's: --rotate=-30 (a minus number needs the =
  --write        Make the files. Without it, only shows the plan
  --skip-native  With --write, do not add the iOS and Android projects`

const args = process.argv.slice(2).filter((arg, index) => !(index === 0 && arg === '--'))
const { values } = parseArgs({
  args,
  options: {
    'sport': { type: 'string' },
    'accent': { type: 'string' },
    'name': { type: 'string' },
    'label': { type: 'string' },
    'glyph': { type: 'string' },
    'rotate': { type: 'string' },
    'write': { type: 'boolean' },
    'skip-native': { type: 'boolean' },
    'help': { type: 'boolean' },
  },
  allowPositionals: false,
})

if (values.help || !values.sport || !values.accent) {
  console.log(USAGE)
  process.exit(values.help ? 0 : 1)
}

const sport = values.sport
const rotate = values.rotate === undefined ? undefined : Number(values.rotate)
if (rotate !== undefined && !Number.isFinite(rotate)) {
  console.error(`--rotate takes a number of degrees, not "${values.rotate}".`)
  process.exit(1)
}
const label = values.label ?? values.name?.split(':').at(-1)?.trim() ?? `${sport[0]!.toUpperCase()}${sport.slice(1)}`
const options: EditionOptions = {
  sport,
  label,
  name: values.name ?? `Undisclosed Fee: ${label}`,
  accent: values.accent.toUpperCase(),
  glyph: readGlyph(values.glyph, rotate),
}

try {
  const root = getRepoRoot()
  const plan = planEdition(root, options)
  const write = values.write === true
  const folder = folderOf(sport)
  console.log(`${write ? 'Creating' : 'Would create'} ${options.name} (${folder}, accent ${options.accent}):`)
  for (const area of ['app', 'api', 'brand', 'content'])
    console.log(`  + ${folder}/${area}/  (${plan.created.filter(p => p.startsWith(`${folder}/${area}/`)).length} files)`)
  for (const path of plan.created.filter(p => !p.startsWith(`${folder}/`)))
    console.log(`  + ${path}`)
  for (const path of plan.edited)
    console.log(`  ~ ${path}`)
  if (!write) {
    console.log('\nThis was a dry run. Add --write to make the files, the databases, the brand art and the native projects.')
    process.exit(0)
  }

  writeEdition(root, plan, sport)
  const run = (command: string, env: Record<string, string> = {}) => {
    console.log(`\n> ${command}`)
    execSync(command, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } })
  }
  const app = `@ld/app-undisclosed-fee-${sport}`
  const api = `@ld/api-undisclosed-fee-${sport}`
  run('pnpm install')
  run(`pnpm --filter ${app} brand:build`)
  // The schema is every edition's; the roles in the enums are this sport's. Payload writes it from the config alone.
  run(`pnpm --filter ${api} cms:migrate:create initial`)
  run(`pnpm --filter ${api} cms:types`)
  run(`pnpm --filter ${api} cms:importmap`)
  if (!values['skip-native']) {
    // The committed native projects carry the dev identity (docs/native-release.md).
    run(`pnpm --filter ${app} exec cap add ios`, { APP_ENV: 'dev' })
    run(`pnpm --filter ${app} exec cap add android`, { APP_ENV: 'dev' })
    run(`pnpm --filter ${app} native:configure`, { APP_ENV: 'dev' })
  }

  const db = `undisclosed_fee_${sport}`
  console.log(`
Made ${options.name}. It plays now, on placeholder questions. Next:
  0. Its databases: restart pnpm db:dev (it makes every registered api's), or with Docker:
     docker exec ld-mobile-postgres createdb -U payload ${db} && docker exec ld-mobile-postgres createdb -U payload ${db}_test
  1. Words: apps/undisclosed-fee/core/src/editions/${sport}.ts is rugby's, renamed. Rewrite every word, the topics and
     the roles for ${label.toLowerCase()}.
  2. Questions: replace ${folder}/content/data/*.json (by hand, or with a generator like motorsport's), then
     pnpm pipeline ${sport} run   and   pnpm studio ${sport}   to check, schedule and export them.
  3. The ball: draw it in apps/undisclosed-fee/client/src/config/sport.ts, then pnpm --filter ${app} brand:build.
  4. Check it: pnpm review, pnpm --filter ${app} test:e2e, pnpm --filter ${api} test:integration.
  5. Before launch: app.meta.ts (api addresses, sign-in), store notes, the Vercel projects (docs/deployment.md).`)
}
catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
