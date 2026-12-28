import type { ActionContext } from '@ld/backend'
import type { Pace, RaceLap, SteerChange, TimedLap, TrackId } from '@ld/one-lap-core'
import type { Reads } from './shared'
import { findAll, lockName } from '@ld/backend'
import { flat, pairs } from './pairs'
import { me, ownerOf, server } from './shared'

/** Everyone's laps of one track, with the steering that draws their ghosts. */
export async function lapsOn({ payload, req }: Reads, track: TrackId, userIds: number[]): Promise<RaceLap[]> {
  if (userIds.length === 0)
    return []
  const docs = await findAll(payload, { collection: 'laps', where: { and: [{ track: { equals: track } }, { owner: { in: userIds } }] }, ...server, req })
  return docs.map(doc => ({
    userId: String(ownerOf(doc)),
    pace: doc.pace,
    steps: doc.steps,
    changes: pairs<SteerChange>(doc.changes),
    setAt: doc.setAt,
    isLate: doc.isLate,
    isAfter: doc.isAfter,
  }))
}

export interface TrackTime extends TimedLap { track: TrackId, pace: Pace }

/** The laps in the tables of some tracks, at both paces, without their steering. */
export async function timesOver({ payload, req }: Reads, tracks: readonly TrackId[], userIds: number[]): Promise<TrackTime[]> {
  if (userIds.length === 0 || tracks.length === 0)
    return []
  const docs = await findAll(payload, {
    collection: 'laps',
    where: { and: [{ track: { in: [...tracks] } }, { owner: { in: userIds } }, { isAfter: { equals: false } }] },
    select: { owner: true, track: true, pace: true, steps: true, setAt: true },
    ...server,
    req,
  })
  return docs.map(doc => ({ userId: String(ownerOf(doc)), track: doc.track, pace: doc.pace, steps: doc.steps, setAt: doc.setAt }))
}

export interface NewLap {
  track: TrackId
  pace: Pace
  steps: number
  changes: SteerChange[]
  setAt: string
  isLate: boolean
  isAfter: boolean
}

export interface Kept {
  isKept: boolean
  /** Their best until now, or null for a first lap. */
  before: TimedLap | null
}

/** Keeps a lap if it is the caller's quickest. The same time again changes nothing: whoever set it first still did. */
export async function keepIfQuicker(ctx: ActionContext, lap: NewLap): Promise<Kept> {
  // One lap at a time from each person, so a slower one arriving alongside cannot land second.
  await lockName(ctx.req, `one-lap:lap:${me(ctx)}:${lap.track}`)
  const found = await ctx.payload.find({
    collection: 'laps',
    where: { and: [{ owner: { equals: me(ctx) } }, { track: { equals: lap.track } }, { pace: { equals: lap.pace } }, { isAfter: { equals: lap.isAfter } }] },
    limit: 1,
    ...server,
    req: ctx.req,
  })
  const best = found.docs[0]
  const before = best ? { userId: String(me(ctx)), steps: best.steps, setAt: best.setAt } : null
  if (before && before.steps <= lap.steps)
    return { isKept: false, before }
  const data = { ...lap, changes: flat(lap.changes) }
  if (best)
    await ctx.payload.update({ collection: 'laps', id: best.id, data, ...server, req: ctx.req })
  else
    await ctx.payload.create({ collection: 'laps', data: { ...data, owner: me(ctx) }, ...server, req: ctx.req })
  return { isKept: true, before }
}
