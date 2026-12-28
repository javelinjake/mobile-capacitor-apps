import type { SentTrack, TodayResponse, TrackId, TrackTable } from '@ld/one-lap-core'
import { levelById } from '@ld/one-lap-core'
import { useServerNow } from '@ld/react-utils'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { withWaitingLaps } from './lap-queue'
import { raceApi } from './race-api'
import { raceKeys } from './race-keys'

/** The server's clock, as this phone knows it. */
function useClock(answer: { now: number } | undefined, receivedAt: number) {
  return useServerNow(answer?.now, 1000, receivedAt)
}

export interface Today extends TrackTable {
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

/** One track to drive. */
export interface Race extends TrackTable {
  track: SentTrack
  /** Today's closes at midnight. A past one is from a season, and in no table. A level is always open. */
  kind: 'today' | 'past' | 'level'
}

export interface RaceView {
  race: Race | null
  problem: unknown
  now: number
  /** The day whose track is open, once known. */
  today: string | undefined
  askAgain: () => void
}

/** Long enough to drive for a while without asking again, and short enough for a mate's new lap to turn up. */
const TRACK_STAYS_FRESH = 5 * 60_000

const trackQuery = (id: TrackId) => ({ queryKey: raceKeys.track(id), queryFn: () => raceApi.track(id), staleTime: TRACK_STAYS_FRESH })

/** Fetches a track before it is asked for, so it can be driven with no signal. */
export function useTrackAhead(id: TrackId | undefined) {
  const client = useQueryClient()
  useEffect(() => {
    if (id)
      void client.prefetchQuery(trackQuery(id))
  }, [client, id])
}

/** One track: a level or today's, which are free, or one from a season, which the server checks. */
export function useRace(id: TrackId): RaceView {
  const outbox = useOutbox()
  const { items } = useOutboxSnapshot(outbox)
  const { today, now, isBehind, problem, askAgain } = useToday()
  const isLevel = levelById(id) !== null
  const isToday = today?.day === id
  const other = useQuery({ ...trackQuery(id), enabled: isLevel || (today !== null && !isToday) })

  const race = useMemo<Race | null>(() => {
    if (isToday)
      return today.track && { ...today, track: today.track, kind: 'today' }
    return other.data ? { ...withWaitingLaps(other.data, id, items), kind: isLevel ? 'level' : 'past' } : null
  }, [today, isToday, isLevel, other.data, id, items])

  return {
    race,
    problem: isToday ? (today.track ? null : problem) : (other.error ?? (today || isLevel ? null : problem)),
    now,
    today: isBehind ? undefined : today?.day,
    askAgain: () => {
      askAgain()
      if (isLevel || (today && !isToday))
        void other.refetch()
    },
  }
}
