import type { SharedResponse } from '@ld/one-lap-core'
import { randomBytes } from 'node:crypto'
import { defineAction, serverNow } from '@ld/backend'
import { raceDay } from '@ld/one-lap-core'
import { isDayKey } from '@ld/utils/date/local-time'
import { pairs } from '../race/pairs'
import { driversOf, requireName } from '../race/racers'
import { asking, me, ownerOf, refuse, server } from '../race/shared'
import { requireTrack } from '../race/tracks'

/** `POST /api/race/share` `{ day, pace, name? }`: a link that lets anybody race your best lap of that day, and only that. */
export const shareAction = defineAction({
  path: '/race/share',
  idempotent: false,
  rateLimit: { limit: 60, windowMs: 3_600_000 },
  handler: async (ctx) => {
    await requireName(ctx, ctx.body.name)
    const pace = ctx.body.pace === 'slower' ? 'slower' : 'normal'
    // Only a day's lap has a link: what it opens talks about a day.
    const day = isDayKey(ctx.body.day) ? ctx.body.day : ''
    const found = await ctx.payload.find({
      collection: 'laps',
      where: { and: [{ owner: { equals: me(ctx) } }, { track: { equals: day } }, { pace: { equals: pace } }, { isAfter: { equals: false } }] },
      limit: 1,
      ...server,
      req: ctx.req,
    })
    const lap = found.docs[0]
    if (!lap)
      throw refuse('lap-missing', 'Drive a lap first, then send it.', 404)
    // The same link for the same day. A quicker lap takes the slower one's place, so an old message gets harder to beat.
    const token = lap.shareToken ?? randomBytes(12).toString('base64url')
    if (!lap.shareToken)
      await ctx.payload.update({ collection: 'laps', id: lap.id, data: { shareToken: token }, ...server, req: ctx.req })
    return { body: { now: serverNow(ctx.req), token } }
  },
})

/** `POST /api/race/shared` `{ token }`: who sent the link and the lap to beat. */
export const sharedAction = defineAction({
  path: '/race/shared',
  ...asking,
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const token = typeof ctx.body.token === 'string' ? ctx.body.token : ''
    const found = /^[\w-]{16}$/.test(token)
      ? await ctx.payload.find({ collection: 'laps', where: { shareToken: { equals: token } }, limit: 1, ...server, req: ctx.req })
      : { docs: [] }
    const lap = found.docs[0]
    if (!lap)
      throw refuse('lap-missing', 'That link doesn’t go to a lap any more.', 404)
    const [driver] = await driversOf(ctx, [ownerOf(lap)])
    const body: SharedResponse = {
      now,
      driver: { name: driver!.name, colour: driver!.colour },
      day: lap.track,
      trackName: (await requireTrack(ctx, lap.track, now)).name,
      pace: lap.pace,
      steps: lap.steps,
      changes: lap.track === raceDay(now) ? pairs(lap.changes) : null,
    }
    return { body }
  },
})
