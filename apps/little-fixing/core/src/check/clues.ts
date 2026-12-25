import type { PlasticId } from '../rules/types'

/** Which plastics a clue points at, going only by its words. There should be one, and it should be the right one. */

/** What says it is this plastic's job and nobody else's. The longest match counts, so "boiling water" is not "water". */
const GOOD_FOR: Record<PlasticId, string[]> = {
  PLA: ['indoors', 'inside', 'dry', 'drawer', 'cupboard', 'gentle', 'gently', 'never touched'],
  PETG: ['wet', 'water', 'steam', 'bath', 'washed', 'pulled', 'pulls', 'pulling', 'pushes hard'],
  TPU: ['soft', 'bend', 'bends', 'grip', 'grips', 'slip', 'squash', 'squashes', 'squashed', 'shakes', 'rattle', 'rattles'],
  ASA: ['outside', 'outdoors', 'sun', 'sunshine', 'rain', 'weather', 'wind'],
  Nylon: ['gear', 'teeth', 'rub', 'rubs', 'grinds', 'boiling', 'boiling water', 'heavy', 'weight', 'carries', 'turns all'],
}

/**
 * PETG is for "knocks" and TPU is for "soaking up knocks", so these say only that it is one of the two. They count when
 * nothing else in the clue decides it.
 */
const KNOCKS: PlasticId[] = ['PETG', 'TPU']
const KNOCKED = ['hit', 'hits', 'knock', 'knocks', 'knocked', 'bump', 'bumps', 'bumped', 'kicked', 'dropped', 'sat on']

const POINTS_AT = new Map<string, PlasticId[]>([
  ...KNOCKED.map((words): [string, PlasticId[]] => [words, KNOCKS]),
  ...Object.entries(GOOD_FOR).flatMap(([plastic, all]) => all.map((words): [string, PlasticId[]] => [words, [plastic as PlasticId]])),
])
const LONGEST_FIRST = [...POINTS_AT.keys()].sort((a, b) => b.length - a.length)
const KNOWN_WORDS = new RegExp(`\\b(?:${LONGEST_FIRST.join('|')})\\b`, 'g')

export function suits(clue: string): PlasticId[] {
  const pointers = [...clue.toLowerCase().matchAll(KNOWN_WORDS)].map(([words]) => POINTS_AT.get(words)!)
  const sure = pointers.filter(plastics => plastics.length === 1)
  return [...new Set((sure.length > 0 ? sure : pointers).flat())].sort()
}
