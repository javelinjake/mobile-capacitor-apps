import type { LevelsResponse } from '@ld/one-lap-core'
import { defineAction, serverNow } from '@ld/backend'
import { LEVELS, raceDay, starTimesOf } from '@ld/one-lap-core'
import { crewsOf, sentCrews } from '../crews/crews'
import { timesOver } from '../race/laps'
import { bestAt } from '../race/levels'
import { driversOf, meAsDriver } from '../race/racers'
import { asking, me } from '../race/shared'
import { levelTracks, roughMap } from '../race/tracks'

const IDS = LEVELS.map(level => level.id)

/** `POST /api/race/levels`: every level as a small map, with your best on each and which of your mates have driven it. */
export const levelsAction = defineAction({
  path: '/race/levels',
  ...asking,
  handler: async (ctx) => {
    const now = serverNow(ctx.req)
    const crews = await crewsOf(ctx, me(ctx))
    const people = [...new Set([me(ctx), ...crews.flatMap(crew => crew.members.map(member => Number(member.userId)))])]
    const [tracks, times, drivers, sent, mine] = await Promise.all([levelTracks(ctx, IDS), timesOver(ctx, IDS, people), driversOf(ctx, people), sentCrews(ctx, crews, raceDay(now)), meAsDriver(ctx)])
    const byId = new Map(tracks.map(track => [track.id, track]))
    const body: LevelsResponse = {
      now,
      me: mine,
      drivers,
      crews: sent,
      // One that has not been loaded yet is left out, rather than shown as something nobody can drive.
      levels: IDS.flatMap((id) => {
        const track = byId.get(id)
        if (!track)
          return []
        const laps = times.filter(lap => lap.track === id).sort((a, b) => a.steps - b.steps)
        const [yours, theirs] = [laps.filter(lap => lap.userId === mine.id), laps.filter(lap => lap.userId !== mine.id)]
        return [{ id, name: track.name, map: roughMap(track.points), stars: starTimesOf(track.quick), mine: { normal: bestAt(yours, 'normal'), slower: bestAt(yours, 'slower') }, mates: [...new Set(theirs.map(lap => lap.userId))] }]
      }),
    }
    return { body }
  },
})
