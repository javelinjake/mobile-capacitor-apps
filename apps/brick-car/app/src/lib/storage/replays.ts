import type { ReplayRecord } from '@ld/brick-car-core'
import { REPLAY_BUDGET_BYTES, ReplayRecordSchema, replaysToEvict } from '@ld/brick-car-core'
import { storageForTests as kv } from './db'

interface ReplayMeta {
  id: string
  runId: string
  signature: string
  sizeBytes: number
  pinned: boolean
  createdAt: number
}

const key = (id: string) => `replay:${id}`
const metaKey = (id: string) => `replaymeta:${id}`

async function allMeta(): Promise<ReplayMeta[]> {
  const keys = (await kv.keys()).filter(k => k.startsWith('replaymeta:'))
  const metas = await Promise.all(keys.map(k => kv.get<ReplayMeta>(k)))
  return metas.filter((meta): meta is ReplayMeta => Boolean(meta))
}

export async function getReplay(id: string): Promise<ReplayRecord | null> {
  const parsed = ReplayRecordSchema.safeParse(await kv.get(key(id)))
  return parsed.success ? parsed.data : null
}

/**
 * Keeps a replay and applies the retention rule: the latest replay for each challenge-and-settings signature and the
 * personal-best one are pinned; when the total goes over the budget the oldest unpinned replays go first. Runs and
 * their results are never touched here: only the picture of the run is dropped.
 */
export async function storeReplay(replay: ReplayRecord, signature: string): Promise<void> {
  // The record first: eviction finds replays through it, so a replay must never exist without one. If the replay
  // itself then does not fit, the record goes too.
  await kv.set(metaKey(replay.id), { id: replay.id, runId: replay.runId, signature, sizeBytes: replay.sizeBytes, pinned: true, createdAt: replay.createdAt } satisfies ReplayMeta)
  try {
    await kv.set(key(replay.id), replay)
  }
  catch (error) {
    await kv.remove(key(replay.id)).catch(() => {})
    await kv.remove(metaKey(replay.id)).catch(() => {})
    throw error
  }
}

/** After a run is saved: pin the latest and the best for this signature, unpin the rest, and trim to the budget. */
export async function rebalanceReplays(signature: string, bestRunId: string | null, budget = REPLAY_BUDGET_BYTES): Promise<void> {
  const metas = await allMeta()
  const mine = metas.filter(meta => meta.signature === signature)
  const latest = mine.reduce<ReplayMeta | null>((a, b) => (!a || b.createdAt > a.createdAt ? b : a), null)
  for (const meta of mine) {
    const pinned = meta.id === latest?.id || meta.runId === bestRunId
    if (pinned !== meta.pinned) {
      meta.pinned = pinned
      await kv.set(metaKey(meta.id), meta)
    }
  }
  for (const id of replaysToEvict(metas, budget)) {
    await kv.remove(key(id))
    await kv.remove(metaKey(id))
  }
}
