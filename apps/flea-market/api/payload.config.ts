import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { fairActions } from './cms/actions/fair'
import { fairsCollection, seatsCollection, tablesCollection } from './cms/collections/tables'
import { leaveEveryTable } from './cms/tables/leaving'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'flea_market'

/** The Sunday fair and its tables. Everything else in the game stays on the phone. */
export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  // Email is for the administrator, who signs in at /admin. The app never offers it: players are guests.
  auth: { ...appMeta.auth, emailPassword: true, requireEmailVerification: true },
  // The fair is once a week, and somebody who misses a month should still have their place at the table.
  sessionDays: 365,
  // So there is no account for a guest to carry their Sundays over to, and one that is made anyway starts empty.
  guestLink: () => 'discard',
  collections: [tablesCollection, seatsCollection, fairsCollection],
  endpoints: fairActions,
  onOwnerLeaving: leaveEveryTable,
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
