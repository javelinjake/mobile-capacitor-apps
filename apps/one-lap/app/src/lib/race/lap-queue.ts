import type { Outbox, OutboxItem } from '@ld/offline'
import type { LapResponse, LevelsResponse, Pace, PastResponse, RaceLap, TodayResponse, TrackId, TrackResponse, TrackTable } from '@ld/one-lap-core'
import type { QueryClient } from '@tanstack/react-query'
import type { DrivenLap } from './race-api.types'
import { raceApi } from './race-api'
import { raceKeys } from './race-keys'

// Your best lap goes in a queue on the phone before it goes anywhere else, so a dead signal never loses it. It shows in
// your tables from there, and leaves the queue once the server has driven it again and said what it is worth.

const LAP = 'race:lap'

/** A lap waiting to be sent. The extra parts are only for showing it: the server is not sent them and would not care. */
export interface WaitingLap extends DrivenLap {
  steps: number
  /** By the server's clock, as near as the phone knows it. */
  drivenAt: string
  isAfter: boolean
}

export async function queueLap(outbox: Outbox, lap: WaitingLap) {
  await outbox.enqueue(LAP, lap, `${LAP}:${lap.track}:${lap.pace}:${lap.steps}`)
  await outbox.flush()
}

/** A table with one more of your laps in it, if that beats what is there. */
export function withLap<T extends TrackTable>(table: T, { pace, steps, changes, drivenAt, isAfter }: WaitingLap): T {
  const isMine = (lap: RaceLap) => lap.userId === table.me.id && lap.pace === pace && lap.isAfter === isAfter
  const best = table.laps.find(isMine)
  if (best && best.steps <= steps)
    return table
  return { ...table, laps: [...table.laps.filter(lap => !isMine(lap)), { userId: table.me.id, pace, steps, changes, setAt: drivenAt, isLate: false, isAfter }] }
}

/** Your laps that are still on this phone. */
export const waitingLaps = (items: readonly OutboxItem[]) => items.filter(item => item.type === LAP).map(item => item.payload as WaitingLap)

/** A track's table with the laps still on this phone in it. */
export function withWaitingLaps<T extends TrackTable>(table: T, track: TrackId, items: readonly OutboxItem[]): T {
  return waitingLaps(items).filter(lap => lap.track === track).reduce(withLap, table)
}

/** Puts the server's answer where the screens read from, so nothing has to be asked for again. */
function takeAnswer(client: QueryClient, { now, track: id, me, drivers, crews, laps }: LapResponse) {
  const table = { now, me, drivers, crews, laps }
  const best = (pace: Pace) => {
    const mine = laps.filter(lap => lap.userId === me.id && lap.pace === pace).map(lap => lap.steps)
    return mine.length > 0 ? Math.min(...mine) : null
  }
  client.setQueryData<TodayResponse>(raceKeys.today, old => old?.day === id ? { ...old, ...table } : old)
  client.setQueryData<TrackResponse>(raceKeys.track(id), old => old && { ...old, ...table })
  client.setQueryData<LevelsResponse>(raceKeys.levels, old => old && {
    ...old,
    levels: old.levels.map(level => (level.id === id ? { ...level, mine: { normal: best('normal'), slower: best('slower') } } : level)),
  })
  client.setQueriesData<PastResponse>({ queryKey: raceKeys.pasts }, old => old && {
    ...old,
    tracks: old.tracks.map(track => (track.day === id ? { ...track, steps: best('normal') ?? track.steps } : track)),
  })
}

export function registerLapQueue(outbox: Outbox, client: QueryClient) {
  outbox.register<WaitingLap>(LAP, async ({ track, pace, changes }) => {
    takeAnswer(client, await raceApi.sendLap({ track, pace, changes }))
  })
}
