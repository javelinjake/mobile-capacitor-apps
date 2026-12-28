import type { LapResponse, Pace, TodayResponse, TrackResponse } from '@ld/one-lap-core'
import { defineAction, serverNow } from '@ld/backend'
import { arrivalOf, closesAt, levelById, raceDay, readChanges, replay, seasonOf } from '@ld/one-lap-core'
import { tellWhoLostFirst } from '../messages/lost-first'
import { keepIfQuicker } from '../race/laps'
import { requireOpen } from '../race/levels'
import { meAsDriver, saveMe, seasonsOf } from '../race/racers'
import { asking, me, refuse } from '../race/shared'
import { trackTable } from '../race/track-table'
import { requireTrack, sentTrack, trackOf } from '../race/tracks'

const paceOf = (value: unknown): Pace => (value === 'slower' ? 'slower' : 'normal')

/** `POST /api/race/today`: today's track, and what everyone in your groups has done on it. */
export const todayAction = defineAction({
  path: '/race/today',
  ...asking,
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const day = raceDay(now)
    const track = await trackOf(ctx, day, now)
    const body: TodayResponse = { now, day, closesAt: closesAt(day), track: track && sentTrack(track), ...await trackTable(ctx, day, now) }
    return { body }
  },
})

/**
 * `POST /api/race/track` `{ track }`: a level, or a day you missed from a season you own. Today's is free. A level that is
 * not open yet can be looked at, so a phone can fetch the next one before it loses its signal. A lap of it is refused.
 */
export const trackAction = defineAction({
  path: '/race/track',
  ...asking,
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const track = await requireTrack(ctx, ctx.body.track, now)
    if (!levelById(track.id) && track.id !== raceDay(now) && !(await seasonsOf(ctx, [me(ctx)])).get(me(ctx))!.includes(seasonOf(track.id).id))
      throw refuse('season-needed', 'That track comes with the season.', 403)
    const body: TrackResponse = { now, track: sentTrack(track), ...await trackTable(ctx, track.id, now) }
    return { body }
  },
})

/**
 * `POST /api/race/lap` `{ track, pace, changes }`: what your thumbs did. Never a time: the server drives the lap again and
 * works that out itself. A slower lap than your best is thrown away.
 *
 * Sending the same lap twice changes nothing, so it needs no Idempotency-Key: the outbox can retry it freely.
 */
export const lapAction = defineAction({
  path: '/race/lap',
  idempotent: false,
  rateLimit: { limit: 300, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const pace = paceOf(ctx.body.pace)
    const track = await requireTrack(ctx, ctx.body.track, now)
    const changes = readChanges(ctx.body.changes)
    const steps = changes && replay(track, changes, pace)
    if (!changes || steps === null)
      throw refuse('bad-lap', 'That steering doesn’t get round the track.', 422)

    const { id } = track
    const level = levelById(id)
    if (level)
      await requireOpen(ctx, level)
    // A level never closes, so a lap of one always counts.
    const arrival = level ? 'counts' : arrivalOf(id, now, steps!)
    const isAfter = arrival === 'over'
    if (isAfter && !(await seasonsOf(ctx, [me(ctx)])).get(me(ctx))!.includes(seasonOf(id).id))
      throw refuse('season-needed', `${track.name} has closed.`, 403)

    const isLate = arrival === 'late'
    const { isKept, before } = await keepIfQuicker(ctx, { track: id, pace, steps: steps!, changes, setAt: new Date(now).toISOString(), isLate, isAfter })
    const table = await trackTable(ctx, id, now)
    if (isKept && pace === 'normal' && id === raceDay(now))
      ctx.afterCommit(() => tellWhoLostFirst(ctx.payload, table, before, now))
    const body: LapResponse = { now, track: id, steps: steps!, isKept, isLate, ...table }
    return { body }
  },
})

/** `POST /api/race/me` `{ name?, colour? }`: who your mates see. */
export const meAction = defineAction({
  path: '/race/me',
  idempotent: false,
  rateLimit: { limit: 60, windowMs: 3_600_000 },
  handler: async (ctx) => {
    await saveMe(ctx, { name: ctx.body.name, colour: ctx.body.colour })
    return { body: { now: serverNow(ctx.req), me: await meAsDriver(ctx) } }
  },
})
