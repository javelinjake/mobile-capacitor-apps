import type { ContentBundle } from '@ld/undisclosed-fee-core'
import matchdays from '../data/matchdays.json' with { type: 'json' }
import people from '../data/people.json' with { type: 'json' }
import questions from '../data/questions.json' with { type: 'json' }

/**
 * The motorsport seed content: eight matchdays that repeat, and the pool of drivers, team bosses, teams and circuits.
 * The motorsport api's seed script imports it into the database and the motorsport app's mock and offline playtest
 * build play from it. It holds every answer, so the live app must never import it.
 *
 * Generated from Wikipedia's results tables (CC BY-SA 4.0) and Wikidata by `generator/`: answer lists are computed
 * from the facts, shares are estimates from fame. To change it, edit the generator and run
 * `pnpm --filter @ld/undisclosed-fee-motorsport-content build:seed`.
 */
export const seedContent: ContentBundle = {
  people: people.people as ContentBundle['people'],
  questions: questions.questions as ContentBundle['questions'],
  matchdays: matchdays.matchdays,
}
