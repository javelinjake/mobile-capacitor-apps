import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { motorsport } from '@ld/undisclosed-fee-core/editions/motorsport'
import { quizServer } from '@ld/undisclosed-fee-server'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'

// The motorsport edition's api. The game itself (collections, actions, timed jobs) is `@ld/undisclosed-fee-server`;
// this folder is motorsport's identity, database and migrations.

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'undisclosed_fee_motorsport'

export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  auth: { ...appMeta.auth, requireEmailVerification: true },
  ...quizServer({ edition: motorsport, app: { name: appMeta.name } }),
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
