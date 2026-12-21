import type { PlayerPreferences } from '@ld/brick-car-core'
import { defaultPreferences } from '@ld/brick-car-core'
import { create } from 'zustand'
import { carryOverVibration } from '@/lib/feedback'
import { loadPreferences, savePreferences } from '@/lib/storage/db'

interface PrefsState {
  prefs: PlayerPreferences
  loaded: boolean
  load: () => Promise<void>
  update: (patch: Partial<PlayerPreferences>) => void
}

export const usePrefs = create<PrefsState>((set, get) => ({
  prefs: defaultPreferences(),
  loaded: false,
  async load() {
    if (get().loaded)
      return
    const prefs = await loadPreferences()
    carryOverVibration(prefs.vibration)
    set({ prefs, loaded: true })
  },
  update(patch) {
    const prefs = { ...get().prefs, ...patch }
    set({ prefs })
    void savePreferences(prefs)
  },
}))
