import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { duplicateNoteAction } from './cms/actions/duplicate-note'
import { leaveTable, trialActions } from './cms/actions/trial'
import { notesCollection } from './cms/collections/notes'
import { trialGoesCollection, trialPlacesCollection, trialTablesCollection, trialWinsCollection } from './cms/collections/trial'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'thatll_do'

/**
 * The server is only for the weekly trial's table. The game itself, and the flock, live on the phone and need none of it.
 * Players are guests: nobody signs in. Email is only for the administrator.
 */
export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  auth: { ...appMeta.auth, emailPassword: true, requireEmailVerification: true },
  onOwnerLeaving: leaveTable,
  // Notes stay from the template: the shared ownership and client tests use them.
  collections: [notesCollection, trialTablesCollection, trialPlacesCollection, trialGoesCollection, trialWinsCollection],
  endpoints: [duplicateNoteAction, ...trialActions],
  notifications: { types: ['reminder', 'activity'] },
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
