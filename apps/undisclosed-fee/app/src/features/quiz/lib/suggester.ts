import type { PublicPerson } from '@ld/undisclosed-fee-core'
import { DEFAULT_CONFIG } from '@ld/undisclosed-fee-core'
import { createSuggester } from '@ld/utils/search/suggest'

/**
 * Suggestions come from every person on file, right or wrong for the question, ranked by fame and never by the
 * question: an obscure answer only shows once most of the name is typed, so nobody can fish for bargains.
 */
export function peopleSuggester(people: PublicPerson[]) {
  return createSuggester(people, {
    terms: person => [person.name, ...person.aliases],
    weight: person => person.fame,
    minChars: DEFAULT_CONFIG.minChars,
    limit: DEFAULT_CONFIG.maxSuggestions,
  })
}
