import type { Equipment, ExerciseRef, Measure, Pattern } from '../measures'
import { defaultHands, defaultMeasure } from '../measures'

export interface Exercise extends ExerciseRef {
  aliases: string[]
  /** The movement it trains. Null only for a custom exercise nobody has classified. */
  pattern: Pattern | null
  /** Needs no gym: running, walking, skipping. Allowed whatever kit the person says they have. */
  anywhere?: boolean
}

interface Extra { measure?: Measure, hands?: 1 | 2, anywhere?: boolean }

/** One line of the catalogue. `aliases` are extra words to search by, split on "|". */
export function entry(equipment: Equipment, id: string, name: string, pattern: Pattern, aliases = '', extra: Extra = {}): Exercise {
  return {
    id,
    name,
    equipment,
    measure: extra.measure ?? defaultMeasure(equipment),
    hands: extra.hands ?? defaultHands(equipment),
    pattern,
    aliases: aliases ? aliases.split('|') : [],
    ...(extra.anywhere && { anywhere: true }),
  }
}

/**
 * The id the first catalogue gave an exercise from its name. Saved history points at these, so a name may be
 * corrected but its id never changes: pass the id it was first published with.
 */
export function idFor(equipment: Equipment, name: string) {
  return `${equipment}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}
