import type { Pace, Point, QuickLap, QuickLaps, Season, SentTrack, SteerChange, Track, TrackId } from '@ld/one-lap-core'
import type { Reads } from './shared'
import { findAll } from '@ld/backend'
import { feelOf, levelById, raceDay, starTimesOf } from '@ld/one-lap-core'
import { isDayKey } from '@ld/utils/date/local-time'
import { flat, pairs } from './pairs'
import { refuse, server } from './shared'

export type StoredTrack = Track & { points: SentTrack['points'] }

type KeptLaps = Record<Pace, { steps: number, changes: number[] }>

/** The quick laps as the database keeps them, for the reason in `pairs.ts`. */
export function keptQuick({ normal, slower }: QuickLaps): KeptLaps {
  const kept = ({ steps, changes }: QuickLap) => ({ steps, changes: flat(changes) })
  return { normal: kept(normal), slower: kept(slower) }
}

/** A track as the rest of the game knows it, from its row. */
export function trackFrom(doc: { key: string, name: string, points?: unknown, quick?: unknown }): StoredTrack {
  const { normal, slower } = doc.quick as KeptLaps
  const lap = ({ steps, changes }: KeptLaps[Pace]): QuickLap => ({ steps, changes: pairs<SteerChange>(changes) })
  return { id: doc.key, name: doc.name, points: pairs<Point>(doc.points), quick: { normal: lap(normal), slower: lap(slower) } }
}

/**
 * A level, or a day's track once its day has come. Every read of one track goes through here, so there is one place that
 * keeps tomorrow's to itself. It answers the same for a day with no track, so nobody learns that there is one.
 */
export async function trackOf({ payload, req }: Reads, id: unknown, now: number): Promise<StoredTrack | null> {
  const key = levelById(id)?.id ?? (isDayKey(id) && id <= raceDay(now) ? id : null)
  if (!key)
    return null
  const found = await payload.find({ collection: 'tracks', where: { key: { equals: key } }, limit: 1, ...server, req })
  return found.docs[0] ? trackFrom(found.docs[0]) : null
}

export async function requireTrack(ctx: Reads, id: unknown, now: number): Promise<StoredTrack> {
  const track = await trackOf(ctx, id, now)
  if (!track)
    throw refuse('no-track', 'There is no track for that day.', 404)
  return track
}

export const sentTrack = (track: StoredTrack): SentTrack => ({ ...track, feel: feelOf(track.id), stars: starTimesOf(track.quick) })

/** Some tracks by name, in no order. Only for levels: nothing here looks at whether a day has come. */
export async function levelTracks({ payload, req }: Reads, ids: readonly TrackId[]): Promise<StoredTrack[]> {
  const docs = await findAll(payload, { collection: 'tracks', where: { key: { in: ids.filter(id => levelById(id)) } }, ...server, req })
  return docs.map(trackFrom)
}

/** A season's days that are over, newest first. */
export async function finishedTracks({ payload, req }: Reads, season: Season, now: number): Promise<StoredTrack[]> {
  const docs = await findAll(payload, {
    collection: 'tracks',
    where: { and: [{ key: { greater_than_equal: season.from } }, { key: { less_than_equal: season.to } }, { key: { less_than: raceDay(now) } }] },
    ...server,
    req,
  })
  return docs.map(trackFrom).sort((a, b) => (a.id < b.id ? 1 : -1))
}

/** Every eighth point: enough to draw a small map, and too few to drive on. */
export const roughMap = (points: SentTrack['points']) => points.filter((_, i) => i % 8 === 0)
