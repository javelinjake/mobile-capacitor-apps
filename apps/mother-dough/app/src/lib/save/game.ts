import type { Save, Settings, Starter } from '@ld/mother-dough-core'
import { decodeSave, newSave } from '@ld/mother-dough-core'
import { createKeyValueStorage } from '@ld/native'
import { createSavedGame } from '@ld/offline'
import { useSyncExternalStore } from 'react'

/** The one save on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = createSavedGame<Save>({
  storage: createKeyValueStorage('mother-dough'),
  fresh: newSave,
  decode: decodeSave,
})

export const readSave = () => game.getView().save

export function useSaveStatus() {
  return useSyncExternalStore(game.subscribe, () => game.getView().status)
}

/** The save, redrawing when it changes. */
export function useSave(): Save {
  return useSyncExternalStore(game.subscribe, readSave)
}

export const useSettings = (): Settings => useSave().settings

export function changeSettings(change: Partial<Settings>) {
  game.change(save => ({ ...save, settings: { ...save.settings, ...change } }))
}

/** The save of somebody with a starter. The screens that need one are only ever drawn with one (`WithStarter`). */
export function useHim(): Save & { starter: Starter } {
  const save = useSave()
  if (!save.starter)
    throw new Error('Nobody in the jar')
  return save as Save & { starter: Starter }
}
