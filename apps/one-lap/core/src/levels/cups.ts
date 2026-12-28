import type { Feel } from '../track/kinds'
import type { TrackId } from '../types'

/** Ten tracks of one sort, worked through in order. They never close. */
export interface Cup {
  id: string
  name: string
  feel: Feel
}

/** In the order they open. */
export const CUPS: readonly Cup[] = [
  { id: 'village', name: 'Village Cup', feel: 'Quick and open' },
  { id: 'harbour', name: 'Harbour Cup', feel: 'Mixed' },
  { id: 'town', name: 'Town Cup', feel: 'Short and fiddly' },
  { id: 'hill', name: 'Hill Cup', feel: 'Long' },
  { id: 'forest', name: 'Forest Cup', feel: 'Long and fiddly' },
]

export const LEVELS_IN_A_CUP = 10

/** One track of a cup. Its id, `village-3`, is what its track is called by. */
export interface Level {
  id: TrackId
  cup: Cup
  /** 1 to 10. */
  number: number
}

const levelIn = (cup: Cup, number: number): Level => ({ id: `${cup.id}-${number}`, cup, number })

/** A cup's levels, in order. */
export const levelsOf = (cup: Cup): Level[] => Array.from({ length: LEVELS_IN_A_CUP }, (_, i) => levelIn(cup, i + 1))

/** Every level, in the order they are worked through. */
export const LEVELS: readonly Level[] = CUPS.flatMap(levelsOf)

const byId = new Map(LEVELS.map(level => [level.id, level]))

/** The level with this id, or null for a day or for nonsense. */
export const levelById = (id: unknown): Level | null => (typeof id === 'string' ? byId.get(id) ?? null : null)

/** The one after it, in the next cup if need be. Null for the last of all. */
export const levelAfter = ({ id }: Level): Level | null => LEVELS[LEVELS.findIndex(level => level.id === id) + 1] ?? null
