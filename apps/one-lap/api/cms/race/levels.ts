import type { ActionContext } from '@ld/backend'
import type { Level, Pace, StarsOn, TrackId } from '@ld/one-lap-core'
import type { TrackTime } from './laps'
import type { StoredTrack } from './tracks'
import { cupBefore, isLevelOpen, openedBy, STARS_FOR_NEXT_CUP, starsFor, starTimesOf } from '@ld/one-lap-core'
import { timesOver } from './laps'
import { me, refuse } from './shared'
import { levelTracks } from './tracks'

/** Somebody's stars on some levels, from their laps. Either pace will do: each has its own times to beat. */
export function starsFrom(tracks: readonly StoredTrack[], mine: readonly TrackTime[]): StarsOn {
  const stars = new Map<TrackId, number>()
  for (const { id, quick } of tracks) {
    const times = starTimesOf(quick)
    for (const lap of mine.filter(one => one.track === id))
      stars.set(id, Math.max(stars.get(id) ?? 0, starsFor(lap.steps, times[lap.pace])))
  }
  return id => stars.get(id) ?? null
}

/** Says no to a lap of a level they have not opened. The phone looks first, so nobody honest sees this. */
export async function requireOpen(ctx: ActionContext, level: Level) {
  const before = openedBy(level)
  if (before.length === 0)
    return
  const deciding = [level, ...before].map(({ id }) => id)
  const [tracks, mine] = await Promise.all([levelTracks(ctx, deciding), timesOver(ctx, deciding, [me(ctx)])])
  if (isLevelOpen(level, starsFrom(tracks, mine)))
    return
  const last = tracks.find(track => track.id === before[0]!.id)
  throw refuse('level-locked', level.number > 1 ? `Earn a star on ${last?.name ?? 'the track before'} first.` : `The ${level.cup.name} opens with ${STARS_FOR_NEXT_CUP} stars from the ${cupBefore(level.cup)!.name}.`, 403)
}

/** The quickest of some laps at one pace, in steps. */
export const bestAt = (laps: readonly TrackTime[], pace: Pace) => laps.filter(lap => lap.pace === pace).reduce<number | null>((best, { steps }) => (best !== null && best <= steps ? best : steps), null)
