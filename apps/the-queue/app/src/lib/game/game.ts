import type { Queue, Save, Settings } from '@ld/the-queue-core'
import type { GameView } from './session'
import { createKeyValueStorage } from '@ld/native'
import { createSnapshotStore } from '@ld/offline'
import { readSave } from '@ld/the-queue-core'
import { useSyncExternalStore } from 'react'
import { clocks } from '@/lib/clock'
import { count } from '@/lib/services/counts'
import { GameSession } from './session'

/** The one queue on this phone. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = new GameSession({
  store: createSnapshotStore<Save>({ storage: createKeyValueStorage('the-queue'), key: 'save', decode: readSave }),
  clocks,
  random: Math.random,
  onEvent: count,
})

/**
 * Reads one thing from the game, and draws again only when that thing changes. The game changes ten times a second, so
 * ask for the words on screen, not the numbers behind them.
 */
export function useGame<T extends string | number | boolean | null | object>(pick: (view: GameView) => T): T {
  return useSyncExternalStore(game.subscribe, () => pick(game.getView()))
}

/** The same, from the queue itself. */
export function useQueue<T extends string | number | boolean | null>(pick: (queue: Queue) => T): T {
  return useGame(view => pick(view.save.queue))
}

export function useSettings(): Settings {
  return useGame(view => view.save.settings)
}
