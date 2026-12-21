import type { Db } from '@ld/ingest'
import type { FullContext } from './context'
import type { SportPack } from './pack'
import type { Terminal } from './review/review'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { ingest, liteDb, loadFame, mergeFacts, reconcile } from '@ld/ingest'
import { gameDay } from '@ld/undisclosed-fee-core'
import { createContext, migrateAll, openDb } from './context'
import { reviewMatches, reviewQuestions } from './review/review'
import { readScope, scopeFor } from './scopes'
import { readLists } from './sources/lists/format'
import { check } from './steps/check'
import { exportContent } from './steps/export'
import { generate } from './steps/generate'
import { applyLists } from './steps/lists'
import { run } from './steps/run'
import { schedule } from './steps/schedule'
import { score } from './steps/score'
import { shares } from './steps/shares'
import { status } from './steps/status'
import { trial } from './steps/trial'
import { verify } from './steps/verify'

/** Every command, the sport's own after the engine's loaders. */
export function usage(pack: SportPack) {
  return `pipeline <command>   (${pack.id})
  migrate                              create or update the database
  sources                              every source and its state
  trial                                20 questions from the trial scope, as a report (no database needed)
  ingest [--scope name] [--source id] [--fresh]
  reconcile                            match records to entities
  merge                                build facts and record who backs them
  load lists | load fame [--refresh]
${Object.values(pack.commands ?? {}).map(c => `  ${c.usage}\n`).join('')}  generate [--template id] [--limit n]
  score
  shares [--no-ai]
  verify [--min-sources n] [--question id]
  check [--no-ai]
  review [--matches]
  schedule --days <n> [--from YYYY-MM-DD]
  export [--out dir]
  run [--scope name] [--fresh] [--no-ai] [--limit n]   everything to check; --limit caps the sport's after-load step
  status`
}

async function refuse(): Promise<never> {
  throw new Error('This command has no database.')
}
const NO_DB: Db = { query: refuse, transaction: refuse, close: async () => {} }

export interface Io extends Terminal {
  env: Record<string, string | undefined>
}

function number(value: string | undefined, name: string): number | undefined {
  if (value === undefined)
    return undefined
  if (!/^\d+$/.test(value))
    throw new Error(`--${name} takes a whole number.`)
  return Number(value)
}

/** Runs one pipeline command for a sport. Football's plug-in is the default, for the engine's own scripts and tests. */
export async function command(argv: string[], io: Io, pack: SportPack): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      'scope': { type: 'string' },
      'source': { type: 'string' },
      'template': { type: 'string' },
      'limit': { type: 'string' },
      'min-sources': { type: 'string' },
      'question': { type: 'string' },
      'days': { type: 'string' },
      'from': { type: 'string' },
      'out': { type: 'string' },
      'fresh': { type: 'boolean' },
      'refresh': { type: 'boolean' },
      'matches': { type: 'boolean' },
      'no-ai': { type: 'boolean' },
    },
  })
  const name = positionals.join(' ')
  const need = (value: string | undefined, flag: string): string => {
    if (!value)
      throw new Error(`${name} needs --${flag}.`)
    return value
  }
  const today = gameDay(Date.now())

  if (name === 'trial') {
    const db = liteDb()
    try {
      await migrateAll(db)
      // Fame from what comes with the entities: page views would take most of an hour.
      const context = await createContext({ pack, db, env: io.env, log: io.say, ai: !values['no-ai'] })
      context.registry.active = context.registry.active.filter(a => a.id !== 'pageviews' && a.id !== 'lists')
      await trial(context, { scope: readScope(pack, values.scope ?? 'trial'), out: values.out ?? join(pack.dirs.out, 'trial.md'), date: today })
    }
    finally {
      await db.close()
    }
    return 0
  }

  const steps: Record<string, (ctx: FullContext) => Promise<unknown>> = {
    'migrate': async ctx => ctx.log(`Applied ${(await migrateAll(ctx.db)).length} migrations.`),
    'sources': async (ctx) => {
      for (const s of ctx.registry.states)
        ctx.log(`${s.id.padEnd(12)} ${s.enabled ? 'on ' : 'off'}  ${s.configured ? 'configured    ' : 'not configured'}  trust ${s.trust}  ${s.provides.join(', ')}`)
      ctx.registry.notices.forEach(ctx.log)
      ctx.log(`AI: ${ctx.ai?.name ?? 'off'}`)
    },
    'ingest': ctx => ingest(ctx, { scope: scopeFor(pack, values.scope), source: values.source, fresh: values.fresh }),
    'reconcile': ctx => reconcile(ctx),
    'merge': ctx => mergeFacts(ctx),
    'load lists': ctx => applyLists(ctx, { lists: readLists(pack) }),
    'load fame': ctx => loadFame(ctx, { refresh: values.refresh }),
    ...Object.fromEntries(Object.entries(pack.commands ?? {}).map(([key, c]) => [key, (ctx: FullContext) => {
      number(values.limit, 'limit')
      return c.run(ctx, { values, env: io.env, say: io.say })
    }])),
    'generate': ctx => generate(ctx, { template: values.template, limit: number(values.limit, 'limit') }),
    'score': ctx => score(ctx),
    'shares': ctx => shares(ctx),
    'verify': ctx => verify(ctx, { minSources: number(values['min-sources'], 'min-sources'), question: values.question }),
    'check': ctx => check(ctx),
    'review': ctx => (values.matches ? reviewMatches(ctx, io) : reviewQuestions(ctx, io)),
    'schedule': ctx => schedule(ctx, { days: number(need(values.days, 'days'), 'days')!, from: values.from, today }),
    'export': ctx => exportContent(ctx, { out: values.out ?? pack.dirs.out, seed: pack.seed }),
    'run': ctx => run(ctx, { scope: scopeFor(pack, values.scope), fresh: values.fresh, lists: readLists(pack), limit: number(values.limit, 'limit') }),
    'status': ctx => status(ctx),
  }
  const step = steps[name]
  if (!step) {
    io.say(usage(pack))
    return name === '' || name === 'help' ? 0 : 1
  }

  // Listing sources needs no database.
  const opened = name === 'sources' ? null : openDb(pack, io.env)
  try {
    if (opened) {
      io.say(`Using ${opened.where}.`)
      if (name !== 'migrate')
        await migrateAll(opened.db)
    }
    const db = opened?.db ?? NO_DB
    await step(await createContext({ pack, db, env: io.env, log: io.say, ai: !values['no-ai'] }))
    return 0
  }
  finally {
    await opened?.db.close()
  }
}
