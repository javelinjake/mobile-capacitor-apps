import type { PastResponse } from '@ld/one-lap-core'
import { defineAction, findAll, serverNow } from '@ld/backend'
import { raceDay, seasonById, seasonOf, starTimes } from '@ld/one-lap-core'
import { seasonsOf } from '../race/racers'
import { asking, me, server } from '../race/shared'
import { finishedTracks, roughMap } from '../race/tracks'

/**
 * `POST /api/race/past` `{ season? }`: the season's finished tracks as small maps, with your best on each. Anyone can look.
 * The points to drive on come from `/race/track`, which asks for the season.
 */
export const pastAction = defineAction({
  path: '/race/past',
  ...asking,
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const today = raceDay(now)
    const current = seasonOf(today)
    const owned = (await seasonsOf(ctx, [me(ctx)])).get(me(ctx))!
    const asked = seasonById(ctx.body.season)
    // One that has not started is not theirs to look at, whatever its id says.
    const season = asked && asked.from <= today && (asked.id === current.id || owned.includes(asked.id)) ? asked : current

    const tracks = await finishedTracks(ctx, season, now)
    const mine = await findAll(ctx.payload, {
      collection: 'laps',
      where: { and: [{ owner: { equals: me(ctx) } }, { pace: { equals: 'normal' } }, { track: { greater_than_equal: season.from } }, { track: { less_than_equal: season.to } }] },
      select: { track: true, steps: true },
      ...server,
      req: ctx.req,
    })
    const best = new Map<string, number>()
    for (const { track, steps } of mine)
      best.set(track, Math.min(steps, best.get(track) ?? Number.POSITIVE_INFINITY))

    const seasons = [...new Set([current.id, ...owned])].map(id => seasonById(id)!).sort((a, b) => (a.from < b.from ? 1 : -1))
    const body: PastResponse = {
      now,
      season,
      isOwned: owned.includes(season.id),
      seasons,
      tracks: tracks.map(({ id, name, points, quick }) => ({ day: id, name, map: roughMap(points), steps: best.get(id) ?? null, stars: starTimes(quick.normal.steps) })),
    }
    return { body }
  },
})
