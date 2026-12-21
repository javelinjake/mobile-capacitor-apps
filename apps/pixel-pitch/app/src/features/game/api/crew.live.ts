import type { ClashGoResult, ClashStatus, CrewAnswer, CrewCard, CrewStatus, GameResponse, Reward, SuperGoResult, SuperView } from '@ld/pixel-pitch-core'
import type { CrewApi } from './crew-api.types'
import { getApi } from '@/lib/api/client'
import { sendOnce } from './send-once'

/** A write: one key per intent until answered, so a tap again after a lost answer is applied once (`sendOnce`). */
const act = (path: string, body: Record<string, unknown> = {}) => sendOnce<CrewStatus>(path, body)
/** A read: no key; the api answers it fresh each time. */
const look = <T>(path: string, body: Record<string, unknown> = {}) => getApi().action<T>(path, body)

export const crewApi: CrewApi = {
  status: () => look<CrewStatus>('/crew/status'),
  find: query => look<{ crews: CrewCard[], score: number }>('/crew/find', { query }),
  preview: code => look<{ crew: CrewCard }>('/crew/preview', { code }),
  create: input => act('/crew/create', { ...input }),
  join: target => act('/crew/join', { ...target }),
  findMe: () => act('/crew/find-me'),
  ask: crewId => act('/crew/ask', { crewId }),
  withdraw: crewId => act('/crew/withdraw', { crewId }),
  answer: (memberId, accept) => sendOnce<CrewAnswer>('/crew/answer', { memberId, accept }),
  leave: () => act('/crew/leave'),
  remove: memberId => act('/crew/remove', { memberId }),
  promote: (memberId, role) => act('/crew/promote', { memberId, role }),
  edit: change => act('/crew/edit', { ...change }),
  giveToTreasury: coins => sendOnce<GameResponse & { treasury: number }>('/crew/treasury/give', { coins }),
  shout: shout => act('/crew/shout', { shout }),
  report: input => sendOnce<{ reported: true }>('/crew/report', { ...input }),
  superView: () => look<SuperView>('/crew/super'),
  startSuperGo: () => sendOnce<GameResponse>('/crew/super/start', {}),
  finishSuperGo: taps => sendOnce<GameResponse & SuperGoResult & { counted: boolean }>('/crew/super/finish', { taps }),
  claimSuperChest: week => sendOnce<GameResponse & { rewards: Reward[] }>('/crew/super/claim', { week }),
  clashView: () => look<ClashStatus>('/crew/clash'),
  startClashGo: () => sendOnce<GameResponse>('/crew/clash/start', {}),
  finishClashGo: taps => sendOnce<GameResponse & ClashGoResult & { counted: boolean }>('/crew/clash/finish', { taps }),
  claimClashChest: week => sendOnce<GameResponse & { rewards: Reward[] }>('/crew/clash/claim', { week }),
}
