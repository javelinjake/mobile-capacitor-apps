import type { DayTable, SentTrack, TodayResponse } from '@ld/one-lap-core'
import { useServerNow } from '@ld/react-utils'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { withWaitingLaps } from './lap-queue'
import { raceApi } from './race-api'
import { raceKeys } from './race-keys'

/** The server's clock, as this phone knows it. */
function useClock(answer: { now: number } | undefined, receivedAt: number) {
  return useServerNow(answer?.now, 1000, receivedAt)
}

export interface Today extends DayTable {
  day: string
  closesAt: number
  /** Null only if nobody has made a track for today. */
  track: SentTrack | null
}

export interface TodayView {
  /** Null while it is on its way, and once the day it is about has closed. */
  today: Today | null
  now: number
  /** The day has turned and the new track has not arrived. */
  isBehind: boolean
  problem: unknown
  isAsking: boolean
  askAgain: () => void
}

/** Today's track and everyone's laps on it, with your own waiting laps put in. Asked for again as each screen opens. */
export function useToday(): TodayView {
  const outbox = useOutbox()
  const { items } = useOutboxSnapshot(outbox)
  const { data, dataUpdatedAt, error, isFetching, refetch } = useQuery({ queryKey: raceKeys.today, queryFn: raceApi.today, refetchInterval: 60_000, staleTime: 5000 })
  const now = useClock(data, dataUpdatedAt)
  const isBehind = data !== undefined && now >= data.closesAt

  // Midnight: the track on the screen is yesterday's.
  useEffect(() => {
    if (isBehind)
      void refetch()
  }, [isBehind, refetch])

  const today = useMemo(() => data && !isBehind ? withWaitingLaps<TodayResponse>(data, data.day, items) : null, [data, isBehind, items])
  return { today, now, isBehind, problem: error, isAsking: isFetching, askAgain: () => void refetch() }
}

/** One track to drive, whichever day it is from. */
export interface Race extends DayTable {
  track: SentTrack
  isToday: boolean
}

export interface RaceView {
  race: Race | null
  problem: unknown
  now: number
  /** The day whose track is open, once known. */
  today: string | undefined
  askAgain: () => void
}

/** The track of one day: today's, which is free, or one from a season, which the server checks. */
export function useRace(day: string): RaceView {
  const outbox = useOutbox()
  const { items } = useOutboxSnapshot(outbox)
  const { today, now, isBehind, problem, askAgain } = useToday()
  const isToday = today?.day === day
  const old = useQuery({ queryKey: raceKeys.track(day), queryFn: () => raceApi.track(day), enabled: today !== null && !isToday, staleTime: 5 * 60_000 })

  const race = useMemo<Race | null>(() => {
    if (isToday)
      return today.track && { ...today, track: today.track, isToday: true }
    return old.data ? { ...withWaitingLaps(old.data, day, items), isToday: false } : null
  }, [today, isToday, old.data, day, items])

  return {
    race,
    problem: isToday ? (today.track ? null : problem) : (old.error ?? (today ? null : problem)),
    now,
    today: isBehind ? undefined : today?.day,
    askAgain: () => {
      askAgain()
      if (today && !isToday)
        void old.refetch()
    },
  }
}
