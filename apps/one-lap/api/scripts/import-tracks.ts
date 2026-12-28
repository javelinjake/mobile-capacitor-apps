import process from 'node:process'
import { allTracks } from '@ld/one-lap-content'
import { importTracks } from '../cms/race/import-tracks'
import config from '../payload.config'

/**
 * Loads every season's tracks and the levels into the database. Run after `cms:migrate`, and again when more are made:
 * `pnpm --filter @ld/api-one-lap cms:tracks`. It adds and updates, and refuses to change a track already raced.
 */
const { getPayload } = await import('payload')
const payload = await getPayload({ config })
const { added, changed, same } = await importTracks(payload, allTracks(), Date.now())
console.log(`${added} tracks added, ${changed} changed, ${same} as they were.`)
process.exit(0)
