import type { Scope, StepResult } from '@ld/ingest'
import type { FullContext } from '../context'
import type { ListFile } from '../sources/lists/format'
import { ingest, loadFame, mergeFacts, reconcile } from '@ld/ingest'
import { check } from './check'
import { generate } from './generate'
import { applyLists } from './lists'
import { score } from './score'
import { shares } from './shares'
import { verify } from './verify'

/**
 * Ingest through check. Every step is safe to repeat, and ingest carries on from where an unfinished one stopped. The
 * sport's `afterLoad` runs after the merge; `limit` caps it (football: how many infoboxes are read).
 */
export async function run(ctx: FullContext, options: { scope: Scope, fresh?: boolean, lists: ListFile[], limit?: number }): Promise<StepResult> {
  const steps: Array<() => Promise<StepResult>> = [
    () => ingest(ctx, { scope: options.scope, fresh: options.fresh }),
    () => reconcile(ctx),
    () => mergeFacts(ctx),
    // The sport's own step after a load, such as football's Wikipedia infoboxes.
    ...ctx.pack.afterLoad ? [async () => (await ctx.pack.afterLoad!(ctx, { limit: options.limit })) ?? { step: 'after-load', counts: {}, notes: [] }] : [],
    ...ctx.registry.active.some(a => a.id === 'lists') ? [() => applyLists(ctx, { lists: options.lists })] : [],
    () => loadFame(ctx),
    () => generate(ctx),
    () => score(ctx),
    () => shares(ctx),
    () => verify(ctx),
    () => check(ctx),
  ]
  const counts: Record<string, number> = {}
  const notes: string[] = []
  for (const step of steps) {
    const result = await step()
    Object.entries(result.counts).forEach(([key, value]) => (counts[`${result.step}.${key}`] = value))
    notes.push(...result.notes)
  }
  return { step: 'run', counts, notes }
}
