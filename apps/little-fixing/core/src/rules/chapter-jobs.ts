import type { Save } from './types'
import { hasComeUp } from './other-light'
import { extras } from './parts'

/**
 * The jobs that come with a chapter. Each chapter with a story of its own says when its jobs come round, in a line here, and
 * they all work the same way after that: nobody waits for a morning between them, and none of them holds up anything else.
 */
export const chapterTurns: Record<string, (save: Save, part: string) => boolean> = {
  'other-light': hasComeUp,
}

const SET_OF = new Map(extras.flatMap(({ id, set }) => set && Object.hasOwn(chapterTurns, set) ? [[id, set] as const] : []))

export const isOfAChapter = (part: string) => SET_OF.has(part)

/** Whether a job’s part of its chapter has come round. Everything that is not one of them has nothing here to wait for. */
export function isInTheStoryYet(save: Save, part: string): boolean {
  const set = SET_OF.get(part)
  return set === undefined || chapterTurns[set]!(save, part)
}
