import type { Save, Village } from '../rules/types'
import type { When } from '../story/when'
import type { Instead, Later, Use } from './types'
import { daysAfter } from '../story/when'

/** By part, what a thing says once it is in. `nextDay` is for words that take a night: somebody has come by, or slept on it. */
export type LaterWords = Record<string, string | string[] | { nextDay: string }>

/** Something to look at. The last of `later` that counts wins. */
export function look(label: string, says: string, later: LaterWords = {}): Use {
  return { kind: 'look', label, says: [says], later: inOrder(later) }
}

/** Something to look at that is not the same all year. The first of these that is so wins, until one of `later` does. */
export const allYear = (use: Use, ...instead: Instead[]): Use => use.kind === 'look' ? { ...use, instead } : use

/** What it says in place of the usual while this is so: `rather(inMonths('January'), 'There’s ice on the top.')`. */
export const rather = (when: When, says: string): Instead => ({ when, says: [says] })

/** What a thing you look at says today. */
export function saysToday(village: Village, save: Save, { says, later, instead }: Extract<Use, { kind: 'look' }>): string[] {
  const since = later?.findLast(({ after, nextDay }) => daysAfter(after, nextDay ? 1 : 0)(village, save))
  return (since ?? instead?.find(({ when }) => when(village, save)))?.says ?? says
}

export function inOrder(later: LaterWords): Later[] {
  return Object.entries(later).map(([after, words]) =>
    typeof words === 'object' && 'nextDay' in words ? { after, nextDay: true, says: [words.nextDay] } : { after, says: [words].flat() })
}
