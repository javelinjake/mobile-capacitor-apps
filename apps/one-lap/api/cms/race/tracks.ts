import type { Point, Season, SentTrack, Track } from '@ld/one-lap-core'
import type { Reads } from './shared'
import { findAll } from '@ld/backend'
import { kindFor, raceDay } from '@ld/one-lap-core'
import { isDayKey } from '@ld/utils/date/local-time'
import { pairs } from './pairs'
import { refuse, server } from './shared'

export type StoredTrack = Track & { points: SentTrack['points'] }

/**
 * A day's track, or nothing before its day has come. Every read of one track goes through here, so there is one place
 * that keeps tomorrow's to itself. It answers the same for a day with no track, so nobody learns that there is one.
 */
export async function trackOf({ payload, req }: Reads, day: unknown, now: number): Promise<StoredTrack | null> {
  if (!isDayKey(day) || day > raceDay(now))
    return null
  const found = await payload.find({ collection: 'tracks', where: { day: { equals: day } }, limit: 1, ...server, req })
  const doc = found.docs[0]
  return doc ? { day: doc.day, name: doc.name, points: pairs<Point>(doc.points) } : null
}

export async function requireTrack(ctx: Reads, day: unknown, now: number): Promise<StoredTrack> {
  const track = await trackOf(ctx, day, now)
  if (!track)
    throw refuse('no-track', 'There is no track for that day.', 404)
  return track
}

export const sentTrack = ({ day, name, points }: StoredTrack): SentTrack => ({ day, name, points, feel: kindFor(day).feel })

/** A season's days that are over, newest first. */
export async function finishedTracks({ payload, req }: Reads, season: Season, now: number): Promise<StoredTrack[]> {
  const docs = await findAll(payload, {
    collection: 'tracks',
    where: { and: [{ day: { greater_than_equal: season.from } }, { day: { less_than_equal: season.to } }, { day: { less_than: raceDay(now) } }] },
    ...server,
    req,
  })
  return docs.map(doc => ({ day: doc.day, name: doc.name, points: pairs<Point>(doc.points) })).sort((a, b) => (a.day < b.day ? 1 : -1))
}

/** Every eighth point: enough to draw a small map, and too few to drive on. */
export const roughMap = (points: SentTrack['points']) => points.filter((_, i) => i % 8 === 0)
