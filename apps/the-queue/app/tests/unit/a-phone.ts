import type { SnapshotStorage } from '@ld/offline'
import type { Queue, Save } from '@ld/the-queue-core'
import type { GameEvent } from '@/lib/game/events'
import { createSnapshotStore } from '@ld/offline'
import { readSave } from '@ld/the-queue-core'
import { afterEach } from 'vitest'
import { GameSession } from '@/lib/game/session'

export const MINUTE = 60
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR
const NINE_IN_THE_MORNING = Date.UTC(2026, 11, 16, 9)

const open: GameSession[] = []
afterEach(() => open.splice(0).forEach(game => game.dispose()))

/** Somewhere to keep a save, which outlives the app being closed. */
export function storage(): SnapshotStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: async key => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async key => void data.delete(key),
  }
}

/** A phone with the game on it, and a clock the test moves by hand. */
export function aPhone() {
  const time = { steady: 0, wall: NINE_IN_THE_MORNING }
  const disk = storage()
  const events: GameEvent[] = []

  function newApp() {
    const game = new GameSession({
      store: createSnapshotStore<Save>({ storage: disk, key: 'save', decode: readSave }),
      clocks: { steady: () => time.steady, wall: () => time.wall },
      random: () => 0.5,
      onEvent: event => events.push(event),
    })
    open.push(game)
    return game
  }

  /** Time goes by with the game on screen. Tapping the button is what makes it look at the clock. */
  function play(game: GameSession, seconds: number) {
    for (let left = seconds; left > 0; left -= 1) {
      time.steady += Math.min(1, left) * 1000
      time.wall += Math.min(1, left) * 1000
      game.replace(save => save)
    }
  }

  return {
    time,
    disk,
    events,
    play,
    /** Opens the app. */
    open: async () => {
      const game = newApp()
      await game.boot()
      return game
    },
    /** Time goes by with the app closed. */
    wait: (seconds: number) => {
      time.wall += seconds * 1000
    },
  }
}

export const queueOf = (game: GameSession) => game.getView().save.queue

/** Puts the queue where the test wants it, with somebody already playing. */
export function setUp(game: GameSession, queue: Partial<Queue>, save: Partial<Save> = {}) {
  game.replace(before => ({ ...before, step: 'playing', ...save, queue: { ...before.queue, ...queue } }))
}
