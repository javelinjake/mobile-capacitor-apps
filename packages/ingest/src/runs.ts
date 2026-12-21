import type { Queryable } from './db/db'
import type { Cursor } from './types'

export interface RunKey { step: string, source?: string, scope?: string }

export interface Run {
  id: number
  /** Where the last unfinished run of the same key stopped. */
  resumeFrom?: Cursor
}

/** Opens a run. If the last one with this key did not finish, its cursor comes back to carry on from. */
export async function startRun(db: Queryable, key: RunKey, options: { fresh?: boolean } = {}): Promise<Run> {
  const params = [key.step, key.source ?? null, key.scope ?? null]
  const [last] = await db.query<{ status: string, cursor: Cursor | null }>(
    'select status, cursor from pipeline.pipeline_runs where step = $1 and source is not distinct from $2 and scope is not distinct from $3 order by id desc limit 1',
    params,
  )
  const resumeFrom = !options.fresh && last && last.status !== 'done' ? last.cursor ?? undefined : undefined
  const [row] = await db.query<{ id: string | number }>(
    `insert into pipeline.pipeline_runs (step, source, scope, status, cursor) values ($1, $2, $3, 'running', $4) returning id`,
    [...params, resumeFrom ? JSON.stringify(resumeFrom) : null],
  )
  return { id: Number(row!.id), resumeFrom }
}

export async function saveCursor(db: Queryable, id: number, cursor: Cursor, counts: Record<string, number>): Promise<void> {
  await db.query('update pipeline.pipeline_runs set cursor = $2, counts = $3 where id = $1', [id, JSON.stringify(cursor), JSON.stringify(counts)])
}

export async function finishRun(db: Queryable, id: number, counts: Record<string, number>, error?: string): Promise<void> {
  await db.query(
    'update pipeline.pipeline_runs set status = $2, counts = $3, error = $4, finished_at = now() where id = $1',
    [id, error ? 'failed' : 'done', JSON.stringify(counts), error ?? null],
  )
}
