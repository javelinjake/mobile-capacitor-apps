import type { Edition } from '@ld/undisclosed-fee-core'
import { NOTIFICATION_TYPES } from '@ld/undisclosed-fee-core'
import { dayActions } from './actions/day'
import { duplicateNoteAction } from './actions/duplicate-note'
import { leagueViewActions } from './actions/league-views'
import { leagueActions } from './actions/leagues'
import { pastActions } from './actions/past'
import { quizActions } from './actions/quiz'
import { contentCollections } from './collections/content'
import { leagueMembersCollection, leaguesCollection, leagueWeeksCollection, nudgesCollection, reactionsCollection } from './collections/leagues'
import { notesCollection } from './collections/notes'
import { answerReportsCollection, dayResultsCollection, pastPlaysCollection, profilesCollection, signingsCollection } from './collections/play'
import { setQuizServer } from './edition'
import { gameConfigGlobal } from './globals/game-config'
import { keepAccountHistory, leaveEveryLeague } from './leagues/leaving'
import { quizTickCron } from './quiz/cron'

export { importContent } from './quiz/import-content'

export interface QuizServerOptions {
  /** The sport this api serves. */
  edition: Edition
  /** The app's name, as the title of a push. */
  app: { name: string }
}

/**
 * The Undisclosed Fee server for one sport: every collection, action and timed job, for `createAppBackend`. Each
 * sport's api is its own `payload.config.ts`, database and migrations around this, so the game is written once.
 *
 *   buildConfig(createAppBackend({ app, migrationDir, ..., ...quizServer({ edition: football, app }) }))
 */
export function quizServer({ edition, app }: QuizServerOptions) {
  setQuizServer(edition, app.name)
  const content = contentCollections(edition)
  return {
    // A guest signing in to an account that has played keeps the account's history (one result a day per player).
    guestLink: keepAccountHistory,
    // Deleting an account, or dropping a guest's data, leaves each league by the same rules as leaving it.
    onOwnerLeaving: leaveEveryLeague,
    // Notes stay from the template: the shared ownership and client tests use them.
    collections: [
      content.people,
      content.questions,
      content.matchdays,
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
  }
}
