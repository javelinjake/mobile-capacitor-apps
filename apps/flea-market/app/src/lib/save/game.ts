import type { Save, Settings } from '@ld/flea-market-core'
import { decodeSave, newSave } from '@ld/flea-market-core'
import { createKeyValueStorage } from '@ld/native'
import { createSavedGame } from '@ld/offline'
import { useSyncExternalStore } from 'react'

/** The one save on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = createSavedGame<Save>({
  storage: createKeyValueStorage('flea-market'),
  fresh: newSave,
  decode: decodeSave,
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

const MOST_SEEDS = 2 ** 31

/** For a new game. Everybody’s days come from it; the Sunday fair has the date instead. */
export const anySeed = () => Math.floor(Math.random() * MOST_SEEDS)
