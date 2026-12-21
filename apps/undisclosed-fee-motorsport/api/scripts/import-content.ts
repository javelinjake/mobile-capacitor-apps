import type { ContentBundle } from '@ld/undisclosed-fee-core'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { importContent } from '@ld/undisclosed-fee-server'
import config from '../payload.config'

/**
 * Loads people.json, questions.json and matchdays.json from a folder, such as the question pipeline's export, into the
 * database. Adds and updates; removes nothing. Safe to run again:
 * `pnpm --filter @ld/api-undisclosed-fee-motorsport cms:import <folder>`.
 */
const dir = process.argv.slice(2).find(arg => arg !== '--')
if (!dir)
  throw new Error('Say which folder: cms:import <dir>')
const read = <K extends keyof ContentBundle>(key: K): ContentBundle[K] => (JSON.parse(readFileSync(resolve(dir, `${key}.json`), 'utf8')) as ContentBundle)[key]
const bundle: ContentBundle = { people: read('people'), questions: read('questions'), matchdays: read('matchdays') }

const { getPayload } = await import('payload')
const payload = await getPayload({ config })
const counts = await importContent(payload, bundle)
console.log(`Imported ${counts.people} people, ${counts.questions} questions and ${counts.matchdays} matchdays.`)
process.exit(0)
