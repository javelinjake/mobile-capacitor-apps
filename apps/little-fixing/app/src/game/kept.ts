import type { RoomId, Save, Standing } from '@ld/little-fixing-core'

/** Everything about a game that survives closing the app. */
export interface Kept {
  save: Save
  here: { room: RoomId } & Standing
  /** The job you asked to be shown the way to. */
  following: string | null
  /** Real seconds played. */
  played: number
}

/**
 * Says when there is something new worth storing: at once when you have done something, and once a village hour when
 * only the clock has moved.
 */
export function createKeeper(first: Save) {
  let stored = first
  return {
    isDue(save: Save, isPassing: boolean): boolean {
      if (save === stored)
        return false
      const isNewHour = save.day !== stored.day || Math.floor(save.minute / 60) !== Math.floor(stored.minute / 60)
      return !isPassing || isNewHour
    },
    stored(save: Save) {
      stored = save
    },
  }
}
