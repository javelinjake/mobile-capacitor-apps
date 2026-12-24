import type { Outbox, OutboxItem } from '@ld/offline'
import type { DayTable, LapResponse, PastResponse, RaceLap, TodayResponse, TrackResponse } from '@ld/one-lap-core'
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
  await outbox.enqueue(LAP, lap, `${LAP}:${lap.day}:${lap.pace}:${lap.steps}`)
  await outbox.flush()
}

/** A table with one more of your laps in it, if that beats what is there. */
export function withLap<T extends DayTable>(table: T, { pace, steps, changes, drivenAt, isAfter }: WaitingLap): T {
  const isMine = (lap: RaceLap) => lap.userId === table.me.id && lap.pace === pace && lap.isAfter === isAfter
  const best = table.laps.find(isMine)
  if (best && best.steps <= steps)
    return table
  return { ...table, laps: [...table.laps.filter(lap => !isMine(lap)), { userId: table.me.id, pace, steps, changes, setAt: drivenAt, isLate: false, isAfter }] }
}

/** The day's table with the laps still on this phone in it. */
export function withWaitingLaps<T extends DayTable>(table: T, day: string, items: readonly OutboxItem[]): T {
  const waiting = items.filter(item => item.type === LAP).map(item => item.payload as WaitingLap)
  return waiting.filter(lap => lap.day === day).reduce(withLap, table)
}

/** Puts the server's answer where the screens read from, so nothing has to be asked for again. */
function takeAnswer(client: QueryClient, { now, day, me, drivers, crews, laps }: LapResponse) {
  const table = { now, me, drivers, crews, laps }
  client.setQueryData<TodayResponse>(raceKeys.today, old => old?.day === day ? { ...old, ...table } : old)
  client.setQueryData<TrackResponse>(raceKeys.track(day), old => old && { ...old, ...table })
  client.setQueriesData<PastResponse>({ queryKey: raceKeys.pasts }, old => old && {
    ...old,
    tracks: old.tracks.map((track) => {
      const mine = laps.filter(lap => lap.userId === me.id && lap.pace === 'normal').map(lap => lap.steps)
      return track.day === day && mine.length > 0 ? { ...track, steps: Math.min(...mine) } : track
    }),
  })
}

export function registerLapQueue(outbox: Outbox, client: QueryClient) {
  outbox.register<WaitingLap>(LAP, async ({ day, pace, changes }) => {
    takeAnswer(client, await raceApi.sendLap({ day, pace, changes }))
  })
}
