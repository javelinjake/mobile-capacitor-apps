import type { ContentBundle } from '@ld/undisclosed-fee-core'
import matchdays from '../data/matchdays.json' with { type: 'json' }
import people from '../data/people.json' with { type: 'json' }
import questions from '../data/questions.json' with { type: 'json' }

/**
 * The seed content: five matchdays that repeat, and the people pool. The api's seed script imports it into the
 * database and the app's mock and offline playtest build play from it. It holds every answer, so the live app must
 * never import it (a test on the live bundle checks).
 *
 * Shares and fame are the content author's estimates. To change it, edit `generator/build-seed.cjs` and run
 * `pnpm --filter @ld/undisclosed-fee-content build:seed`.
 */
export const seedContent: ContentBundle = {
  people: people.people as ContentBundle['people'],
  questions: questions.questions as ContentBundle['questions'],
  matchdays: matchdays.matchdays,
}
