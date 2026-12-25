import type { Later, Use } from './types'

/** By part, what a thing says once it is in. `nextDay` is for words that take a night: somebody has come by, or slept on it. */
export type LaterWords = Record<string, string | string[] | { nextDay: string }>

/** Something to look at. The last of `later` that counts wins. */
export function look(label: string, says: string, later: LaterWords = {}): Use {
  return { kind: 'look', label, says: [says], later: inOrder(later) }
}

export function inOrder(later: LaterWords): Later[] {
  return Object.entries(later).map(([after, words]) =>
    typeof words === 'object' && 'nextDay' in words ? { after, nextDay: true, says: [words.nextDay] } : { after, says: [words].flat() })
}
