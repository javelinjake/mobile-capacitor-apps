import type { AnswerListEntry } from '@ld/undisclosed-fee-core'

/** How many answers show at first. A question can have hundreds: the rest are behind the search and "Show all". */
export const SHORT = 12

/**
 * The answers worth seeing first, in the list's own order (cheapest first): the one you signed, the ones your mates
 * signed, the most signed today, then the cheapest until there are `SHORT`. A list that already fits is left alone.
 */
export function shortList(all: AnswerListEntry[], mates?: Map<string, string[]>): AnswerListEntry[] {
  if (all.length <= SHORT)
    return all
  const popular = all.filter(answer => answer.pickedToday > 0).sort((a, b) => b.pickedToday - a.pickedToday)
  const wanted = [...all.filter(answer => answer.mine), ...all.filter(answer => mates?.get(answer.personId)?.length), ...popular, ...all]
  const picked = new Set<string>()
  for (const answer of wanted) {
    if (picked.size < SHORT)
      picked.add(answer.personId)
  }
  return all.filter(answer => picked.has(answer.personId))
}
