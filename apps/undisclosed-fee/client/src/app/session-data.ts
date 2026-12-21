import { scopeStorageKey } from '@ld/offline'
import { clientSetup } from '../config/client'
import { offlineStorage } from '../lib/platform/storage'

/** Removes the cached screens this device holds for one user. Called when an account is deleted. */
export async function clearUserData(userId: string) {
  await offlineStorage.remove(scopeStorageKey('query-cache', clientSetup().slug, userId))
}
