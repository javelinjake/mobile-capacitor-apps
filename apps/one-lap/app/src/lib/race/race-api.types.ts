import type { NotificationPrefs, NotificationPrefsPatch } from '@ld/api-client'
import type { ColourId, CrewPreview, CrewResponse, LapResponse, LevelsResponse, Me, Pace, PastResponse, SharedResponse, SteerChange, TodayResponse, TrackId, TrackResponse, WeekResponse } from '@ld/one-lap-core'

/** What your thumbs did on one track. There is no time in it: the server works that out. */
export interface DrivenLap {
  track: TrackId
  pace: Pace
  changes: SteerChange[]
}

/** Everything the app asks the server. The mock answers the same way. */
export interface RaceApi {
  today: () => Promise<TodayResponse>
  track: (id: TrackId) => Promise<TrackResponse>
  levels: () => Promise<LevelsResponse>
  sendLap: (lap: DrivenLap) => Promise<LapResponse>
  past: (season?: string) => Promise<PastResponse>
  saveMe: (change: { name?: string, colour?: ColourId }) => Promise<{ now: number, me: Me }>
  shareLap: (lap: { day: string, pace: Pace, name?: string }) => Promise<{ now: number, token: string }>
  sharedLap: (token: string) => Promise<SharedResponse>
  /** `key` stays the same while one press is tried again, so it can only count once. */
  startCrew: (name: string, myName?: string, key?: string) => Promise<CrewResponse>
  joinCrew: (code: string, myName?: string, key?: string) => Promise<CrewResponse>
  leaveCrew: (crewId: string, key?: string) => Promise<CrewResponse>
  previewCrew: (code: string) => Promise<CrewPreview>
  week: (crewId: string, pace: Pace) => Promise<WeekResponse>
  messages: () => Promise<NotificationPrefs>
  changeMessages: (change: NotificationPrefsPatch) => Promise<NotificationPrefs>
}
