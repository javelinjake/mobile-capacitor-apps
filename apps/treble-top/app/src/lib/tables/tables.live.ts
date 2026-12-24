import type { ApiClient } from '@ld/api-client'
import type { TablesResponse } from '@ld/treble-top-core'
import type { TablesApi } from './tables-api'

/** The api app. Its answers are checked where they are made: both sides use the same types from the core. */
export function createLiveTables(getApi: () => ApiClient): TablesApi {
  return {
    read: date => getApi().action<TablesResponse>('/tonight/tables', { date }),
    start: (table, key) => getApi().action<TablesResponse>('/tonight/start-table', { ...table }, key),
    join: (seat, key) => getApi().action<TablesResponse>('/tonight/join', { ...seat }, key),
    leave: (seat, key) => getApi().action<TablesResponse>('/tonight/leave', { ...seat }, key),
    putUp: (score, key) => getApi().action<TablesResponse>('/tonight/score', { ...score }, key),
  }
}
