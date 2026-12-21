import type { Queryable } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { LogEntry, LogKind } from './log'
import type { QuestionSnapshot } from './snapshot'
import { markUndone, ReviewError, undoable } from './log'
import { restore } from './snapshot'

type Restorer = (db: Queryable, target: string, before: unknown) => Promise<void>

const restorers: Partial<Record<LogKind, Restorer>> = {
  async question(db, target, before) {
    const [now] = await db.query<{ status: string }>('select status from pipeline.questions where id = $1', [target])
    if (now && (now.status === 'scheduled' || now.status === 'used'))
      throw new ReviewError('This question is on a matchday now, so the change cannot be undone.', 409)
    await restore(db, target, before as QuestionSnapshot | null)
  },
}

/** Lets another part of the review add undo for its own kind of change. */
export function registerRestorer(kind: LogKind, restorer: Restorer): void {
  restorers[kind] = restorer
}

/** Reverses the change named, or the latest one, putting back exactly what it replaced. */
export async function undo(ctx: Pick<FeeContext, 'db'>, id?: number): Promise<LogEntry> {
  return ctx.db.transaction(async (db) => {
    const { entry, before } = await undoable(db, id)
    const restorer = restorers[entry.kind]
    if (!restorer)
      throw new ReviewError(`A change to a ${entry.kind} cannot be undone here.`, 409)
    await restorer(db, entry.target, before)
    await markUndone(db, entry.id)
    return entry
  })
}
