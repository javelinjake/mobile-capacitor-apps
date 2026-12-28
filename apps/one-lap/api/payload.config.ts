import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { createCrewAction, joinCrewAction, leaveCrewAction, previewCrewAction, weekAction } from './cms/actions/crews'
import { levelsAction } from './cms/actions/levels'
import { pastAction } from './cms/actions/past'
import { lapAction, meAction, todayAction, trackAction } from './cms/actions/race'
import { shareAction, sharedAction } from './cms/actions/share'
import { crewMembersCollection, crewsCollection } from './cms/collections/crews'
import { lapsCollection, racersCollection } from './cms/collections/racers'
import { tracksCollection } from './cms/collections/tracks'
import { leaveEveryCrew } from './cms/crews/leaving'
import { raceTickCron } from './cms/messages/race-tick'
import { MESSAGE_TYPES } from './cms/messages/tell'
import { seasonPaidOrRefunded } from './cms/race/purchases'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'one_lap'

export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  // Every player is a guest: a first name and a car colour, no email. A purchase follows them to a new phone through
  // "Restore a purchase". Email is on here, and not in the app, for the administrator's own account.
  auth: { ...appMeta.auth, emailPassword: true },
  collections: [tracksCollection, racersCollection, lapsCollection, crewsCollection, crewMembersCollection],
  endpoints: [todayAction, trackAction, lapAction, meAction, levelsAction, pastAction, shareAction, sharedAction, createCrewAction, previewCrewAction, joinCrewAction, leaveCrewAction, weekAction, raceTickCron],
  onOwnerLeaving: leaveEveryCrew,
  purchases: { onEvent: seasonPaidOrRefunded },
  // One a day at most. The quiet hours start late, so "two hours left" can go out at ten.
  notifications: { types: [...MESSAGE_TYPES], maxPerDay: 1, defaultQuietHours: { start: '23:00', end: '08:00' } },
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
