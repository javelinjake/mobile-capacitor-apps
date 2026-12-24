import type { Save, Settings } from '@ld/any-other-business-core'
import { decodeSave, mendSave, MOTIONS, newSave } from '@ld/any-other-business-core'
import { createKeyValueStorage } from '@ld/native'
import { createSaveKeeper } from '@ld/offline'
import { useSyncExternalStore } from 'react'

function decode(raw: unknown) {
  const read = decodeSave(raw)
  return read.ok ? { ok: true as const, value: mendSave(MOTIONS, read.save) } : read
}

/** The one save on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = createSaveKeeper<Save>({ storage: createKeyValueStorage('aob'), key: 'save', decode, fresh: newSave })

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
