import { foldName } from './fold'

export interface SuggestOptions<T> {
  /** The item's searchable names: its name first, then any aliases ("Kevin Phillips", "Super Kev"). */
  terms: (item: T) => readonly string[]
  /** How well known it is: higher is suggested first. Default 0 for every item. */
  weight?: (item: T) => number
  /** Fewest characters (after folding) before anything is suggested. Default 3. */
  minChars?: number
  /** Most suggestions. Default 4. */
  limit?: number
}

interface Prepared<T> {
  item: T
  /** Each folded term, with its words. */
  terms: Array<{ text: string, words: string[] }>
}

/**
 * Whether a folded query matches a folded term: the query starts the whole term or one of its words ("phil" matches
 * "kevin phillips"), or, for a query of several words, each of its words starts a word of the term in order
 * ("kev phi" matches "kevin phillips").
 */
function matches(term: { text: string, words: string[] }, query: string, queryWords: string[]): boolean {
  if (term.text.startsWith(query))
    return true
  if (queryWords.length === 1)
    return term.words.some(word => word.startsWith(query))
  let next = 0
  for (const word of term.words) {
    if (word.startsWith(queryWords[next])) {
      next += 1
      if (next === queryWords.length)
        return true
    }
  }
  return false
}

/**
 * Prepares a list for type-ahead once (folding every name and ranking every item) and returns the lookup for each
 * keystroke. Suggestions are ranked by weight (highest first), then the shorter name, then alphabetically, whatever
 * the query, so the list is sorted once here and a lookup stops at the first `limit` matches. Deterministic.
 */
export function createSuggester<T>(items: readonly T[], options: SuggestOptions<T>): (query: string) => T[] {
  const minChars = options.minChars ?? 3
  const limit = options.limit ?? 4
  const weight = options.weight ?? (() => 0)

  const ranked = items
    .map((item, index) => {
      const names = options.terms(item)
      const folded = names.map(foldName).filter(Boolean)
      return {
        index,
        weight: weight(item),
        name: folded[0] ?? '',
        prepared: { item, terms: folded.map(text => ({ text, words: text.split(' ') })) } satisfies Prepared<T>,
      }
    })
    .filter(row => row.prepared.terms.length > 0)
    .sort((a, b) => b.weight - a.weight
      || a.name.length - b.name.length
      || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
      || a.index - b.index)
    .map(row => row.prepared)

  return (query: string) => {
    const folded = foldName(query)
    if (folded.length < Math.max(1, minChars) || limit <= 0)
      return []
    const queryWords = folded.split(' ')
    // Matching across word starts needs a query of three or more characters, so "a b" does not match everything.
    const words = folded.length >= 3 ? queryWords : [folded]
    const found: T[] = []
    for (const row of ranked) {
      if (row.terms.some(term => matches(term, folded, words))) {
        found.push(row.item)
        if (found.length >= limit)
          break
      }
    }
    return found
  }
}

/** One-off type-ahead over a list. For a lookup on every keystroke, make one `createSuggester` and reuse it. */
export function suggest<T>(items: readonly T[], query: string, options: SuggestOptions<T>): T[] {
  return createSuggester(items, options)(query)
}
