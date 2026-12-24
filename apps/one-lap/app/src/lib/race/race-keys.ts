import type { Pace } from '@ld/one-lap-core'

const all = ['race'] as const

export const raceKeys = {
  all,
  today: [...all, 'today'] as const,
  track: (day: string) => [...all, 'track', day] as const,
  pasts: [...all, 'past'] as const,
  past: (season?: string) => [...all, 'past', season ?? 'now'] as const,
  weeks: [...all, 'week'] as const,
  week: (crewId: string, pace: Pace) => [...all, 'week', crewId, pace] as const,
  link: (day: string, pace: Pace) => ['race-link', day, pace] as const,
  shared: (token: string) => [...all, 'shared', token] as const,
  invite: (code: string) => [...all, 'invite', code] as const,
  messages: [...all, 'messages'] as const,
}
