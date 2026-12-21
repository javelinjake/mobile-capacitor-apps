import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { NOTIFICATION_TYPES } from '@ld/undisclosed-fee-core'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { dayActions } from './cms/actions/day'
import { duplicateNoteAction } from './cms/actions/duplicate-note'
import { leagueViewActions } from './cms/actions/league-views'
import { leagueActions } from './cms/actions/leagues'
import { pastActions } from './cms/actions/past'
import { quizActions } from './cms/actions/quiz'
import { matchdaysCollection, peopleCollection, questionsCollection } from './cms/collections/content'
import { leagueMembersCollection, leaguesCollection, leagueWeeksCollection, nudgesCollection, reactionsCollection } from './cms/collections/leagues'
import { notesCollection } from './cms/collections/notes'
import { answerReportsCollection, dayResultsCollection, pastPlaysCollection, profilesCollection, signingsCollection } from './cms/collections/play'
import { gameConfigGlobal } from './cms/globals/game-config'
import { keepAccountHistory, leaveEveryLeague } from './cms/leagues/leaving'
import { quizTickCron } from './cms/quiz/cron'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'undisclosed_fee'

export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  auth: { ...appMeta.auth, requireEmailVerification: true },
  // A guest signing in to an account that has played keeps the account's history (one result a day per player).
  guestLink: keepAccountHistory,
  // Deleting an account, or dropping a guest's data, leaves each league by the same rules as leaving it.
  onOwnerLeaving: leaveEveryLeague,
  // Notes stay from the template: the shared ownership and client tests use them.
  collections: [
    peopleCollection,
    questionsCollection,
    matchdaysCollection,
    profilesCollection,
    dayResultsCollection,
    signingsCollection,
    answerReportsCollection,
    leaguesCollection,
    leagueMembersCollection,
    leagueWeeksCollection,
    reactionsCollection,
    nudgesCollection,
    notesCollection,
    // Last, so the migration that added it left the other collections' index names alone.
    pastPlaysCollection,
  ],
  globals: [gameConfigGlobal],
  endpoints: [...quizActions, ...pastActions, ...dayActions, ...leagueActions, ...leagueViewActions, quizTickCron, duplicateNoteAction],
  // Push preferences, quiet hours and the daily cap (see docs/backend.md, Notifications).
  // A nudge is one mate's choice, not the app's: it sits outside the 3-a-day cap.
  notifications: { types: [...NOTIFICATION_TYPES], maxPerDay: 3, uncappedTypes: ['nudge'], defaultQuietHours: { start: '22:00', end: '08:00' } },
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
