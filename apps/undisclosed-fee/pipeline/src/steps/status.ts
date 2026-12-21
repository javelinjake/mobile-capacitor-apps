import type { StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'

export async function status(ctx: FeeContext): Promise<StepResult> {
  const { db, log } = ctx
  const counts: Record<string, number> = {}
  const group = async (label: string, sql: string) => {
    const rows = await db.query<{ key: string, n: string }>(sql)
    log(`${label}: ${rows.map(r => `${r.key} ${r.n}`).join(', ') || 'none'}`)
    rows.forEach(r => (counts[`${label}.${r.key}`] = Number(r.n)))
  }
  await group('Entities', 'select kind as key, count(*) as n from pipeline.entities group by 1 order by 1')
  await group('Facts', 'select status as key, count(*) as n from pipeline.facts group by 1 order by 1')
  await group('Fame', `select coalesce(fame_source, 'none') as key, count(*) as n from pipeline.entities group by 1 order by 1`)
  await group('Matches to review', `select status as key, count(*) as n from pipeline.match_review group by 1 order by 1`)
  await group('Questions', 'select status as key, count(*) as n from pipeline.questions group by 1 order by 1')
  await group('Approved by answer kind', `select answer_kind as key, count(*) as n from pipeline.questions where status in ('approved', 'scheduled') group by 1 order by 1`)
  await group('Matchdays', `select 'filled' as key, count(*) as n from pipeline.matchdays having count(*) > 0`)
  const runs = await db.query<{ step: string, source: string | null, scope: string | null, status: string, error: string | null }>(
    'select distinct on (step, source, scope) step, source, scope, status, error from pipeline.pipeline_runs order by step, source, scope, id desc',
  )
  runs.forEach(r => log(`Last ${r.step}${r.source ? ` ${r.source}` : ''}${r.scope ? ` (${r.scope})` : ''}: ${r.status}${r.error ? ` - ${r.error}` : ''}`))
  return { step: 'status', counts, notes: [] }
}
