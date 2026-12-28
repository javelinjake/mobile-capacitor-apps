import { scopeStorageKey } from '@ld/offline'
import { appConfig } from '@/config/app.config'
import { offlineStorage } from '@/lib/platform/storage'
import { forgetLaps } from '@/lib/race/lap-count'
import { forgetRivals } from '@/lib/race/rival'

/** Removes everything this phone holds for an account that has been deleted: kept screens, waiting laps and counts. */
export async function clearUserData(userId: string) {
  forgetLaps()
  forgetRivals()
  await Promise.all([
    offlineStorage.remove(scopeStorageKey('query-cache', appConfig.projectId, userId)),
    offlineStorage.remove(scopeStorageKey('outbox', appConfig.projectId, userId)),
  ])
}
