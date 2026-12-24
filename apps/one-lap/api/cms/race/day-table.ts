import type { ActionContext } from '@ld/backend'
import type { DayTable } from '@ld/one-lap-core'
import { raceDay } from '@ld/one-lap-core'
import { crewsOf, sentCrews } from '../crews/crews'
import { lapsOn } from './laps'
import { driversOf, seasonsOf } from './racers'
import { me } from './shared'

/** Everyone the caller can see, and what each of them did on one day's track. Nobody outside their groups is in it. */
export async function dayTable(ctx: ActionContext, day: string, now: number): Promise<DayTable> {
  const crews = await crewsOf(ctx, me(ctx))
  const people = [...new Set([me(ctx), ...crews.flatMap(crew => crew.members.map(member => Number(member.userId)))])]
  const [drivers, seasons, sent, laps] = await Promise.all([
    driversOf(ctx, people),
    seasonsOf(ctx, [me(ctx)]),
    sentCrews(ctx, crews, raceDay(now)),
    lapsOn(ctx, day, people),
  ])
  const mine = String(me(ctx))
  return {
    me: { ...drivers.find(driver => driver.id === mine)!, seasons: seasons.get(me(ctx))! },
    drivers,
    crews: sent,
    // What a mate does on an old track is for them. Only laps from the day itself are in its table.
    laps: laps.filter(lap => !lap.isAfter || lap.userId === mine),
  }
}
