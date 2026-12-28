import type { Shown } from '@/game/shown'
import { told } from '@ld/little-fixing-core'

/** What was last said to somebody who is listening rather than looking. */
export interface Heard {
  words: string
  /** Where they were standing, what was round them, and what there was to do next. */
  stop: string
  around: string
  goal: string
  /** The last day they were told what it is like outside. */
  day: number
}

export const SILENCE: Heard = { words: '', stop: '', around: '', goal: '', day: 0 }

/**
 * Where you are, said once each time you stop, with what to do next when there is nothing in front of you. The first time
 * each day starts with the month and the weather, because everybody else has seen them out of the window. Nothing while
 * somebody talks or a page is open: those speak for themselves. The same object back means there is nothing new to say.
 */
export function hear(before: Heard, { save, line, page, room, at, facing, hint, goal, isSitting, ...shown }: Shown): Heard {
  if (line || page)
    return before.words ? { ...SILENCE, day: before.day } : before
  const around = isSitting ? `A: ${hint}.` : shown.around
  const stop = `${room} ${at.x},${at.y} ${facing} ${hint}`
  // What is round you is only written afresh when you have stopped, so until then this is the middle of a walk.
  if (around !== before.around && stop !== before.stop) {
    const today = save.day === before.day ? '' : `It’s ${told.dayOutside(save)}. `
    return { words: `${today}${hint ? around : `${around} ${goal}.`}`, stop, around, goal, day: save.day }
  }
  if (goal !== before.goal && !hint)
    return { ...before, words: `${goal}.`, around, goal }
  // Somebody else is walking about, and you are not. Nobody wants every step of that.
  return around === before.around ? before : { ...before, around }
}
