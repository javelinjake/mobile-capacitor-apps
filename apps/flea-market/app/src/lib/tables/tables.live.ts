import type { ApiClient } from '@ld/api-client'
import type { TablesResponse } from '@ld/flea-market-core'
import type { TablesApi } from './tables-api'

/** The api app. Its answers are checked where they are made: both sides use the same types from the core. */
export function createLiveTables(getApi: () => ApiClient): TablesApi {
  return {
    read: date => getApi().action<TablesResponse>('/fair/tables', { date }),
    start: (table, key) => getApi().action<TablesResponse>('/fair/start-table', { ...table }, key),
    join: (seat, key) => getApi().action<TablesResponse>('/fair/join', { ...seat }, key),
    leave: (seat, key) => getApi().action<TablesResponse>('/fair/leave', { ...seat }, key),
    send: (go, key) => getApi().action<TablesResponse>('/fair/send', { ...go }, key),
  }
}
