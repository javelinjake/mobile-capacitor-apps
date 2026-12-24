import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { tonightActions } from './cms/actions/tonight'
import { nightsCollection, seatsCollection, tablesCollection } from './cms/collections/tables'
import { leaveEveryTable } from './cms/tables/leaving'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'treble_top'

/** Tonight’s run and its mates’ tables. Everything else in the game stays on the phone. */
export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  // Email is for the administrator, who signs in at /admin. The app never offers it: players are guests.
  auth: { ...appMeta.auth, emailPassword: true, requireEmailVerification: true },
  // So there is no account for a guest to carry their nights over to, and one that is made anyway starts empty.
  guestLink: () => 'discard',
  collections: [tablesCollection, seatsCollection, nightsCollection],
  endpoints: tonightActions,
  onOwnerLeaving: leaveEveryTable,
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
