import type { PublicPerson } from '@ld/undisclosed-fee-core'
import type { UseQueryResult } from '@tanstack/react-query'
import { useNow } from '@ld/react-utils'
import { dayRolledSince, gameDay } from '@ld/undisclosed-fee-core'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { gameConfig } from '../config/client'
import { gameApi } from '../lib/game/game-api'

// The game's server state. Each screen renders from the cached copy first (persisted per user), then refreshes.

export const gameKeys = {
  all: ['game'] as const,
  today: () => ['game', 'today'] as const,
  summary: (day?: string) => ['game', 'summary', day ?? 'current'] as const,
  pastDays: () => ['game', 'past'] as const,
  /** A day played late, for nothing: kept apart from the real summary of that day. */
  pastSummary: (day: string) => ['game', 'past', day] as const,
  people: () => ['game', 'people'] as const,
  profile: () => ['game', 'profile'] as const,
  leagues: () => ['game', 'leagues'] as const,
  /** Every league's tables, both views: what a nudge changes. */
  tables: () => ['game', 'table'] as const,
  table: (leagueId: string, view: 'today' | 'week') => ['game', 'table', leagueId, view] as const,
  reveal: (leagueId: string, day?: string) => ['game', 'reveal', leagueId, day ?? 'current'] as const,
  answers: (day: string, index: number) => ['game', 'answers', day, index] as const,
  notifications: () => ['game', 'notifications'] as const,
}

/**
 * A "now" screen (today, a table, today's answers) from the copy kept on the device. The copy is good for a day, so
 * one fetched last night would open as today's: yesterday's table, or yesterday's answers a moment before today's
 * locked screen. A copy whose day has turned since it was fetched is held back, and the screen waits for the fresh
 * one (docs/mobile-ux.md, "Time"). The time passed is measured on the device; the day's turn is the server's.
 */
function useCurrent<T extends { now: number, day?: string }>(query: UseQueryResult<T>) {
  const deviceNow = useNow(60_000)
  const { data, dataUpdatedAt, error } = query
  // What a table shows while its other view loads was already checked when it was the table on screen.
  const rolled = data !== undefined && !query.isPlaceholderData
    && dayRolledSince({ day: data.day ?? gameDay(data.now), now: data.now }, data.now + Math.max(0, deviceNow - dataUpdatedAt), gameConfig())
  return rolled
    ? { data: undefined, dataUpdatedAt, error, isPending: query.isFetching }
    : { data, dataUpdatedAt, error, isPending: query.isPending }
}

export function useToday() {
  return useCurrent(useQuery({ queryKey: gameKeys.today(), queryFn: gameApi.today, refetchInterval: 60_000 }))
}

/** The player's window: today's, a closed day they played (`day`), or a day they played late (`day` and `late`). */
export function useSummary(day?: string, late = false) {
  return useCurrent(useQuery({
    queryKey: day && late ? gameKeys.pastSummary(day) : gameKeys.summary(day),
    queryFn: () => (day && late ? gameApi.pastSummary(day) : gameApi.summary(day)),
  }))
}

/** The closed days that can be played late, and how each stands. */
export function usePastDays() {
  return useCurrent(useQuery({ queryKey: gameKeys.pastDays(), queryFn: gameApi.pastDays }))
}

export function useProfile() {
  return useQuery({ queryKey: gameKeys.profile(), queryFn: gameApi.profile })
}

export function useLeagues() {
  return useCurrent(useQuery({ queryKey: gameKeys.leagues(), queryFn: gameApi.leagues }))
}

export function useTable(leagueId: string, view: 'today' | 'week') {
  return useCurrent(useQuery({ queryKey: gameKeys.table(leagueId, view), queryFn: () => gameApi.table(leagueId, view), placeholderData: keepPreviousData, refetchInterval: 60_000 }))
}

export function useReveal(leagueId: string, day?: string) {
  return useCurrent(useQuery({ queryKey: gameKeys.reveal(leagueId, day), queryFn: () => gameApi.reveal(leagueId, day), refetchInterval: 60_000 }))
}

export function useAnswers(day: string, index: number | null) {
  return useQuery({ queryKey: gameKeys.answers(day, index ?? -1), queryFn: () => gameApi.answers(day, index!), enabled: index !== null })
}

/**
 * The suggestion pool, kept with the rest of the cache: asked again only once an hour, and the server answers "same
 * as before" when nothing changed.
 */
export function usePeople() {
  return useQuery({
    queryKey: gameKeys.people(),
    staleTime: 60 * 60_000,
    gcTime: 7 * 24 * 60 * 60_000,
    queryFn: async ({ client }): Promise<{ version: string, people: PublicPerson[] }> => {
      const cached = client.getQueryData<{ version: string, people: PublicPerson[] }>(gameKeys.people())
      const answer = await gameApi.people(cached?.version)
      return answer.people ? { version: answer.version, people: answer.people } : cached!
    },
  })
}
