import type { Save, Settings } from '@ld/not-next-to-keith-core'
import { createKeyValueStorage } from '@ld/native'
import { useSyncExternalStore } from 'react'
import { createSaveStore, SaveKeeper } from './keeper'

/** The one save on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = new SaveKeeper(createSaveStore(createKeyValueStorage('keith')))

export function useSaveStatus() {
  return useSyncExternalStore(game.subscribe, () => game.getView().status)
}

/** The save, redrawing when it changes. */
export function useSave(): Save {
  return useSyncExternalStore(game.subscribe, () => game.getView().save)
}

export function useSettings(): Settings {
  return useSave().settings
}

export function changeSettings(change: Partial<Settings>) {
  game.change(save => ({ ...save, settings: { ...save.settings, ...change } }))
}
