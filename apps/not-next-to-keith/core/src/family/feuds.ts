import type { Person } from '../types'

/** Two people who are not getting on, and the story of why. */
export const FEUD_IDS = ['keith', 'brothers', 'fryer', 'hat', 'pat'] as const
export type FeudId = typeof FEUD_IDS[number]

export const FEUD_PAIRS: Record<FeudId, readonly [Person, Person]> = {
  keith: ['keith', 'jean'],
  brothers: ['mo', 'dev'],
  fryer: ['bev', 'ray'],
  hat: ['sofia', 'nan'],
  pat: ['pat', 'tony'],
}

/** Pairs who are together already, so the maker never keeps them apart. */
export const SWEETHEARTS: ReadonlyArray<readonly [Person, Person]> = [
  ['chloe', 'marcus'],
  ['priya', 'tom'],
  ['sofia', 'dev'],
]

/** Never in the couple: one has been married to the same argument for years, the other says she's done all that. */
export const NEVER_MARRIED: readonly Person[] = ['keith', 'nan']

function isPair(pair: readonly [Person, Person], a: Person, b: Person): boolean {
  return (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)
}

export function feudBetween(a: Person, b: Person): FeudId | undefined {
  return FEUD_IDS.find(id => isPair(FEUD_PAIRS[id], a, b))
}

export function areSweethearts(a: Person, b: Person): boolean {
  return SWEETHEARTS.some(pair => isPair(pair, a, b))
}

/** Any two relatives without a feud can be married off. Mo and Dev are brothers, which their feud already rules out. */
export function canMarry(a: Person, b: Person): boolean {
  if (a === b || NEVER_MARRIED.includes(a) || NEVER_MARRIED.includes(b))
    return false
  return feudBetween(a, b) === undefined
}
