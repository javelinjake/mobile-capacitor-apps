import type { ActionContext } from '@ld/backend'
import type { Pace, RaceLap, SteerChange, TimedLap } from '@ld/one-lap-core'
import type { Reads } from './shared'
import { findAll, lockName } from '@ld/backend'
import { flat, pairs } from './pairs'
import { me, ownerOf, server } from './shared'

/** Everyone's laps of one day's track, with the steering that draws their ghosts. */
export async function lapsOn({ payload, req }: Reads, day: string, userIds: number[]): Promise<RaceLap[]> {
  if (userIds.length === 0)
    return []
  const docs = await findAll(payload, { collection: 'laps', where: { and: [{ day: { equals: day } }, { owner: { in: userIds } }] }, ...server, req })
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

export interface DatedLap extends TimedLap { day: string }

/** The laps that count towards points over some days, without their steering. */
export async function timesOver({ payload, req }: Reads, days: string[], userIds: number[], pace: Pace): Promise<DatedLap[]> {
  if (userIds.length === 0 || days.length === 0)
    return []
  const docs = await findAll(payload, {
    collection: 'laps',
    where: { and: [{ day: { in: days } }, { owner: { in: userIds } }, { pace: { equals: pace } }, { isAfter: { equals: false } }] },
    select: { owner: true, day: true, steps: true, setAt: true },
    ...server,
    req,
  })
  return docs.map(doc => ({ userId: String(ownerOf(doc)), day: doc.day, steps: doc.steps, setAt: doc.setAt }))
}

export interface NewLap {
  day: string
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
  await lockName(ctx.req, `one-lap:lap:${me(ctx)}:${lap.day}`)
  const found = await ctx.payload.find({
    collection: 'laps',
    where: { and: [{ owner: { equals: me(ctx) } }, { day: { equals: lap.day } }, { pace: { equals: lap.pace } }, { isAfter: { equals: lap.isAfter } }] },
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
