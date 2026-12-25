import { scopeStorageKey } from '@ld/offline'
import { createAppQueryClient, createIdbQueryPersister } from '@ld/react-utils/query'
import { offlineStorage } from '@/lib/platform/storage'
import { getMe, onMe } from './me'

/** Names this app’s things in the phone’s storage. */
export const PROJECT = 'mother-dough'

/** The family as it was last seen, kept on the phone so the tree opens with no signal. */
export const queryClient = createAppQueryClient()
export const persister = createIdbQueryPersister(offlineStorage, scopeStorageKey('query-cache', PROJECT, 'family'))

export const familyKey = () => ['family', getMe()?.id ?? 'nobody'] as const

/** Nobody’s family is left behind for the next person on this phone. */
onMe(() => {
  if (!getMe())
    queryClient.clear()
})
