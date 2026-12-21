import type { GameApi } from './game-api.types'
import { getApi } from '@/lib/api/client'

const ask = <T>(path: string, body: Record<string, unknown> = {}) => getApi().action<T>(path, body)

export const liveGameApi: GameApi = {
  today: () => ask('/quiz/today'),
  next: () => ask('/quiz/next'),
  answer: request => ask('/quiz/answer', { ...request }),
  summary: day => ask('/quiz/summary', day ? { day } : {}),
  answers: (day, index) => ask('/quiz/answers', { day, index }),
  pastDays: () => ask('/quiz/past/list'),
  pastNext: day => ask('/quiz/past/next', { day }),
  pastAnswer: request => ask('/quiz/past/answer', { ...request }),
  pastSummary: day => ask('/quiz/past/summary', { day }),
  report: async (input) => {
    await ask('/quiz/report', input)
  },
  people: version => ask('/quiz/people', version ? { version } : {}),
  profile: () => ask('/profile/get'),
  updateProfile: name => ask('/profile/update', { name }),
  leagues: () => ask('/league/list'),
  createLeague: name => ask('/league/create', { name }),
  previewLeague: code => ask('/league/preview', { code }),
  joinLeague: code => ask('/league/join', { code }),
  leaveLeague: leagueId => ask('/league/leave', { leagueId }),
  renameLeague: (leagueId, name) => ask('/league/rename', { leagueId, name }),
  removeMember: (leagueId, userId) => ask('/league/remove', { leagueId, userId }),
  table: (leagueId, view) => ask('/league/table', { leagueId, view }),
  reveal: (leagueId, day) => ask('/league/reveal', day ? { leagueId, day } : { leagueId }),
  react: async (leagueId, signingId, emoji) => {
    await ask('/league/react', { leagueId, signingId, emoji })
  },
  nudge: (leagueId, userId) => ask('/league/nudge', { leagueId, userId }),
  notificationPrefs: () => getApi().notifications.prefs(),
  updateNotificationPrefs: patch => getApi().notifications.update(patch),
}
