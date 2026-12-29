import type { TablesResponse } from '@ld/flea-market-core'
import { scopeStorageKey } from '@ld/offline'
import { createAppQueryClient, createIdbQueryPersister } from '@ld/react-utils/query'
import { offlineStorage } from '@/lib/platform/storage'
import { getMe, onMe } from './me'

/** Names this app’s things in the phone’s storage. */
export const PROJECT = 'flea-market'

/** The tables as they were last seen, kept on the phone so they open with no signal. */
export const queryClient = createAppQueryClient()
export const persister = createIdbQueryPersister(offlineStorage, scopeStorageKey('query-cache', PROJECT, 'tables'))

export const tablesKey = (date: string) => ['tables', getMe()?.id ?? 'nobody', date] as const

/** Every answer from the server is how all of the tables stand, so it goes straight in. */
export function showTables(tables: TablesResponse) {
  queryClient.setQueryData(tablesKey(tables.date), tables)
}

/** Nobody’s tables are left behind for the next person on this phone. */
onMe(() => {
  if (!getMe())
    queryClient.clear()
})
