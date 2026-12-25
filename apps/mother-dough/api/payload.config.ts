import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { gameActions } from './cms/actions/game'
import { giftsCollection } from './cms/collections/gifts'
import { keepersCollection } from './cms/collections/keepers'
import { reportsCollection } from './cms/collections/reports'
import { startersCollection } from './cms/collections/starters'
import { pieceEndpoints } from './cms/endpoints/pieces'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'mother_dough'

/** Whose piece came from whose, and a copy of each jar. How a starter is doing is worked out on the phone. */
export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  // Email is for the administrator, who signs in at /admin. The app never offers it: players are guests.
  auth: { ...appMeta.auth, emailPassword: true, requireEmailVerification: true },
  // So there is no account for a guest to carry a starter over to, and one that is made anyway starts empty.
  guestLink: () => 'discard',
  // He can be in the fridge for eight weeks, and there is no other way back to him.
  sessionDays: 365,
  collections: [startersCollection, keepersCollection, giftsCollection, reportsCollection],
  endpoints: [...pieceEndpoints, ...gameActions],
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
