import type { RaceApi } from './race-api.types'
import { getApi } from '@/lib/api/client'

const ask = <T>(path: string, body: object = {}, key?: string) => getApi().action<T>(path, { ...body }, key)

export const liveRaceApi: RaceApi = {
  today: () => ask('/race/today'),
  track: track => ask('/race/track', { track }),
  levels: () => ask('/race/levels'),
  sendLap: ({ track, pace, changes }) => ask('/race/lap', { track, pace, changes }),
  past: season => ask('/race/past', season ? { season } : {}),
  saveMe: change => ask('/race/me', change),
  shareLap: lap => ask('/race/share', lap),
  sharedLap: token => ask('/race/shared', { token }),
  startCrew: (name, myName, key) => ask('/crew/create', { name, myName }, key),
  joinCrew: (code, myName, key) => ask('/crew/join', { code, myName }, key),
  leaveCrew: (crewId, key) => ask('/crew/leave', { crewId }, key),
  previewCrew: code => ask('/crew/preview', { code }),
  week: (crewId, pace) => ask('/crew/week', { crewId, pace }),
  messages: () => getApi().notifications.prefs(),
  changeMessages: change => getApi().notifications.update(change),
}
