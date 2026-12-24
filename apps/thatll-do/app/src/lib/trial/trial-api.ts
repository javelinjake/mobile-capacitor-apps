import type { SentGo, TrialTable } from '@ld/thatll-do-core'
import { isMockBuild } from '@/lib/build'
import { createMockTrialApi } from './mock-trial-api'
import { getApi, mockStorage } from './player'

/** What the phone can ask the trial's server. Everything answers with the table as it now stands. */
export interface TrialApi {
  read: () => Promise<TrialTable>
  start: (name: string) => Promise<TrialTable>
  join: (name: string, code: string) => Promise<TrialTable>
  leave: () => Promise<TrialTable>
  /** `key` is the same each time a go is sent, so it only ever counts once. */
  sendGo: (go: SentGo, key: string) => Promise<TrialTable>
}

function createLiveTrialApi(): TrialApi {
  return {
    read: () => getApi().action('/trial/table'),
    start: name => getApi().action('/trial/start', { name }),
    join: (name, code) => getApi().action('/trial/join', { name, code }),
    leave: () => getApi().action('/trial/leave'),
    sendGo: ({ week, go, seconds, lost }, key) => getApi().action('/trial/go', { week, go, seconds, lost }, key),
  }
}

export const trialApi: TrialApi = isMockBuild ? createMockTrialApi(mockStorage) : createLiveTrialApi()
