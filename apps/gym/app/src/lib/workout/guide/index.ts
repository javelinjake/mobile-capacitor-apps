import type { GuideEntry } from './entry'
import { barbell } from './barbell'
import { bodyweight } from './bodyweight'
import { dumbbells } from './dumbbells'
import { cardio, kettlebells } from './kettlebells-cardio'
import { cables, machines } from './machines'

export type { GuideEntry } from './entry'

/** Set to true only once a qualified coach has read every entry. Until then each one says it is a draft. */
export const guideReviewed = false

const guide: Record<string, GuideEntry> = { ...barbell, ...dumbbells, ...machines, ...cables, ...kettlebells, ...cardio, ...bodyweight }

/** The entry for a catalogue exercise. A custom exercise has none: we do not guess at what someone else means. */
export function guideFor(exerciseId: string): GuideEntry | null {
  return Object.hasOwn(guide, exerciseId) ? guide[exerciseId]! : null
}

export const guideIds = Object.keys(guide)
