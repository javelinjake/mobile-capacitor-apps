import process from 'node:process'
import { seedContent } from '@ld/undisclosed-fee-motorsport-content'
import { importContent } from '@ld/undisclosed-fee-server'
import config from '../payload.config'

/**
 * Loads the seed content (five rotating matchdays and the people pool) into the database. Safe to run again: it
 * updates what is there. Run after `cms:migrate`: `pnpm --filter @ld/api-undisclosed-fee-motorsport cms:seed`.
 */
const { getPayload } = await import('payload')
const payload = await getPayload({ config })
const counts = await importContent(payload, seedContent)
console.log(`Seeded ${counts.people} people, ${counts.questions} questions and ${counts.matchdays} matchdays.`)
process.exit(0)
