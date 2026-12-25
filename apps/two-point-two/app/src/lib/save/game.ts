import type { Save, Settings } from '@ld/two-point-two-core'
import { createKeyValueStorage } from '@ld/native'
import { createSavedGame } from '@ld/offline'
import { decodeSave, newSave } from '@ld/two-point-two-core'
import { useSyncExternalStore } from 'react'

/** The one save on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = createSavedGame<Save>({
  storage: createKeyValueStorage('two-point-two'),
  fresh: newSave,
  decode(raw) {
    const read = decodeSave(raw)
    return read.ok ? { ok: true, value: read.save } : read
  },
})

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
