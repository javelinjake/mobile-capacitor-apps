import type { ContentBundle } from '@ld/undisclosed-fee-core'
import matchdays from '../data/matchdays.json' with { type: 'json' }
import people from '../data/people.json' with { type: 'json' }
import questions from '../data/questions.json' with { type: 'json' }

/**
 * The rugby seed content: five matchdays that repeat, and the people pool. The rugby api's seed script imports it into
 * the database and the rugby app's mock and offline playtest build play from it. It holds every answer, so the live
 * app must never import it.
 *
 * Men's rugby union from 1987 on. Shares and fame are the content author's estimates, and each question lists the
 * pages its answers were checked against. To change it, edit `generator/build-seed.cjs` and run
 * `pnpm --filter @ld/undisclosed-fee-rugby-content build:seed`.
 */
export const seedContent: ContentBundle = {
  people: people.people as ContentBundle['people'],
  questions: questions.questions as ContentBundle['questions'],
  matchdays: matchdays.matchdays,
}
