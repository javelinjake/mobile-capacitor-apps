import type { Queryable } from '@ld/ingest'

/** What a logged change was made to. */
export type LogKind = 'question' | 'person' | 'match' | 'list' | 'matchday'

export interface LogEntry {
  id: number
  at: string
  kind: LogKind
  target: string
  action: string
  summary: string
  undone: boolean
}

export interface Change {
  kind: LogKind
  target: string
  action: string
  /** One line a person reads in the history, such as "Added Peter Crouch". */
  summary: string
  /** The whole of what changed, as it was: undoing puts it back. Null when the change created it. */
  before: unknown
  after: unknown
}

/** A refusal a person can act on: the screen shows its message as it is. */
export class ReviewError extends Error {
  constructor(message: string, readonly status: 400 | 404 | 409 = 400) {
    super(message)
  }
}

export async function record(db: Queryable, change: Change): Promise<number> {
  const [row] = await db.query<{ id: string }>(`insert into pipeline.review_log (kind, target, action, summary, before, after) values ($1, $2, $3, $4, $5, $6) returning id`, [change.kind, change.target, change.action, change.summary, JSON.stringify(change.before ?? null), JSON.stringify(change.after ?? null)])
  return Number(row!.id)
}

const SELECT = `select id, at::text as at, kind, target, action, summary, undone_at is not null as undone from pipeline.review_log`

export async function history(db: Queryable, kind: LogKind, target: string, limit = 50): Promise<LogEntry[]> {
  const rows = await db.query<LogEntry & { id: string }>(`${SELECT} where kind = $1 and target = $2 order by id desc limit $3`, [kind, target, limit])
  return rows.map(r => ({ ...r, id: Number(r.id) }))
}

export async function recent(db: Queryable, limit = 50): Promise<LogEntry[]> {
  const rows = await db.query<LogEntry & { id: string }>(`${SELECT} order by id desc limit $1`, [limit])
  return rows.map(r => ({ ...r, id: Number(r.id) }))
}

/**
 * The entry an undo would reverse: the one named, or else the latest. Only the latest change to a thing can be undone,
 * since anything after it was made on top of it.
 */
export async function undoable(db: Queryable, id?: number): Promise<{ entry: LogEntry, before: unknown }> {
  const [row] = await db.query<LogEntry & { id: string, before: unknown }>(id === undefined
    ? `${SELECT.replace(' from', ', before from')} where undone_at is null order by id desc limit 1`
    : `${SELECT.replace(' from', ', before from')} where id = $1`, id === undefined ? [] : [id])
  if (!row)
    throw new ReviewError('There is nothing to undo.', 404)
  if (row.undone)
    throw new ReviewError('That change has already been undone.', 409)
  const [later] = await db.query<{ id: string }>('select id from pipeline.review_log where kind = $1 and target = $2 and id > $3 and undone_at is null limit 1', [row.kind, row.target, row.id])
  if (later)
    throw new ReviewError('A later change was made to the same thing. Undo that first.', 409)
  const { before, ...entry } = row
  return { entry: { ...entry, id: Number(row.id) }, before }
}

export async function markUndone(db: Queryable, id: number): Promise<void> {
  await db.query('update pipeline.review_log set undone_at = now() where id = $1', [id])
}
