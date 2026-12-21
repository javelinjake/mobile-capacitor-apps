import type { NotificationPrefs, NotificationPrefsPatch } from '@ld/api-client'
import type {
  AnswerRequest,
  AnswerResponse,
  AnswersResponse,
  LeaguePreview,
  LeaguesResponse,
  NextResponse,
  NudgeResponse,
  PastDaysResponse,
  ProfileView,
  PublicPerson,
  RevealResponse,
  SummaryResponse,
  TableResponse,
  TodayResponse,
} from '@ld/undisclosed-fee-core'

/** Everything the app asks the server. The live client and the mock implement it the same way. */
export interface GameApi {
  today: () => Promise<TodayResponse>
  next: () => Promise<NextResponse>
  answer: (request: AnswerRequest) => Promise<AnswerResponse>
  summary: (day?: string) => Promise<SummaryResponse>
  answers: (day: string, index: number) => Promise<AnswersResponse>
  /** The closed days that can be played late, for nothing, and what the player did with each. */
  pastDays: () => Promise<PastDaysResponse>
  /** The question to answer in a past day. The first call starts it. */
  pastNext: (day: string) => Promise<NextResponse>
  pastAnswer: (request: AnswerRequest) => Promise<AnswerResponse>
  pastSummary: (day: string) => Promise<SummaryResponse>
  report: (input: { day: string, index: number, typed: string, why?: string }) => Promise<void>
  /** The suggestion pool. `people` is null when `version` is still current. */
  people: (version?: string) => Promise<{ version: string, people: PublicPerson[] | null }>
  profile: () => Promise<ProfileView>
  updateProfile: (name: string) => Promise<ProfileView>
  leagues: () => Promise<LeaguesResponse>
  createLeague: (name: string) => Promise<LeaguesResponse & { leagueId: string }>
  previewLeague: (code: string) => Promise<LeaguePreview>
  joinLeague: (code: string) => Promise<LeaguesResponse & { leagueId: string }>
  leaveLeague: (leagueId: string) => Promise<LeaguesResponse>
  renameLeague: (leagueId: string, name: string) => Promise<LeaguesResponse>
  removeMember: (leagueId: string, userId: string) => Promise<LeaguesResponse>
  table: (leagueId: string, view: 'today' | 'week') => Promise<TableResponse>
  reveal: (leagueId: string, day?: string) => Promise<RevealResponse>
  react: (leagueId: string, signingId: string, emoji: string | null) => Promise<void>
  nudge: (leagueId: string, userId: string) => Promise<NudgeResponse>
  notificationPrefs: () => Promise<NotificationPrefs>
  updateNotificationPrefs: (patch: NotificationPrefsPatch) => Promise<NotificationPrefs>
}
