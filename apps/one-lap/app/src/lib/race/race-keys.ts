import type { Pace, TrackId } from '@ld/one-lap-core'

const all = ['race'] as const

/** Changes when what the server answers does, so an answer kept by an older version is asked for again and never read. */
export const ANSWERS = 'one-lap-2'

export const raceKeys = {
  all,
  today: [...all, 'today'] as const,
  track: (id: TrackId) => [...all, 'track', id] as const,
  levels: [...all, 'levels'] as const,
  pasts: [...all, 'past'] as const,
  past: (season?: string) => [...all, 'past', season ?? 'now'] as const,
  weeks: [...all, 'week'] as const,
  week: (crewId: string, pace: Pace) => [...all, 'week', crewId, pace] as const,
  link: (day: string, pace: Pace) => ['race-link', day, pace] as const,
  shared: (token: string) => [...all, 'shared', token] as const,
  invite: (code: string) => [...all, 'invite', code] as const,
  messages: [...all, 'messages'] as const,
}
