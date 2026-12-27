/** What a thing is called in the middle of a sentence. */

const BY_THE: Record<string, string> = {
  'missing-f': 'a spare letter F',
  'cable-clips': 'a bag of cable clips',
  'plant-pots': 'a stack of plant pots',
  'dragon-eggs': 'a box of dragon eggs',
  'egg-timer': 'an egg timer',
}

/** One of something, in the middle of a sentence: "a music box key", "a set of cup hooks". */
export function aThing({ id, name }: { id: string, name: string }): string {
  const lower = `${name[0]!.toLowerCase()}${name.slice(1)}`
  return BY_THE[id] ?? (/(?:s|feet)$/.test(lower) ? `a set of ${lower}` : `a ${lower}`)
}

/** The same, and what it is in when that is something special: "a box of dragon eggs in silk". */
export function aCopy(item: { id: string, name: string }, finish?: { name: string }): string {
  return finish ? `${aThing(item)} in ${finish.name.toLowerCase()}` : aThing(item)
}

/** What a line says once it knows. */
export function fill(words: string, { thing, who = '' }: { thing: string, who?: string }): string {
  return words.replaceAll('{thing}', thing).replaceAll('{who}', who)
}
