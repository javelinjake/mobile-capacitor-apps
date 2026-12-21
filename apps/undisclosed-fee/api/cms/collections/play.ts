import { ownedCollection } from '@ld/backend'
import { acceptReport } from '../quiz/reports'

/**
 * One player's game for one day. Only the `/quiz` actions write it. `questionIds` freezes the day's five when the game
 * starts, so a content edit later cannot change a game in progress. The totals are copies of the signings, kept so the
 * tables are one query.
 */
export const dayResultsCollection = ownedCollection({
  slug: 'day-results',
  writes: 'server',
  admin: { defaultColumns: ['day', 'owner', 'totalSpend', 'finished'] },
  indexes: [{ fields: ['owner', 'day'], unique: true }, { fields: ['day', 'finished'] }],
  fields: [
    { name: 'day', type: 'text', required: true, index: true },
    { name: 'questionIds', type: 'json', required: true },
    { name: 'startedAt', type: 'date', required: true },
    { name: 'totalSpend', type: 'number', required: true, defaultValue: 0 },
    { name: 'panicBuys', type: 'number', required: true, defaultValue: 0 },
    { name: 'totalTimeMs', type: 'number', required: true, defaultValue: 0 },
    { name: 'answered', type: 'number', required: true, defaultValue: 0 },
    { name: 'finished', type: 'checkbox', required: true, defaultValue: false, index: true },
    { name: 'finishedAt', type: 'date' },
  ],
})

/** Each question a player was served, and what they signed. The fee is fixed when they answer. */
export const signingsCollection = ownedCollection({
  slug: 'signings',
  writes: 'server',
  admin: { defaultColumns: ['day', 'index', 'owner', 'person', 'band', 'fee'] },
  indexes: [{ fields: ['owner', 'day', 'index'], unique: true }, { fields: ['day', 'questionId'] }],
  fields: [
    { name: 'day', type: 'text', required: true, index: true },
    { name: 'index', type: 'number', required: true },
    { name: 'questionId', type: 'text', required: true },
    { name: 'servedAt', type: 'date', required: true },
    { name: 'answeredAt', type: 'date' },
    { name: 'person', type: 'text', admin: { description: 'The personId picked. Empty for a timeout.' } },
    { name: 'band', type: 'text' },
    { name: 'fee', type: 'number' },
    { name: 'share', type: 'number' },
    { name: 'panic', type: 'select', options: ['wrong', 'timeout', 'skip'] },
  ],
})

/** A player's display name and when they usually play (minutes after local midnight), for the morning alert. */
export const profilesCollection = ownedCollection({
  slug: 'profiles',
  writes: 'server',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'owner', 'usualPlayMinute'] },
  indexes: [{ fields: ['owner'], unique: true }],
  fields: [
    { name: 'name', type: 'text', maxLength: 16 },
    { name: 'usualPlayMinute', type: 'number' },
  ],
})

/**
 * "My answer should have counted". Admins read these in the admin. Accepting one (set `status` to accepted, and
 * `acceptedPerson` when the player could not find the person) re-scores the signing and tells the player.
 */
export const answerReportsCollection = ownedCollection({
  slug: 'answer-reports',
  writes: 'server',
  admin: { defaultColumns: ['day', 'index', 'typed', 'status', 'owner'] },
  hooks: { afterChange: [acceptReport] },
  fields: [
    { name: 'day', type: 'text', required: true },
    { name: 'index', type: 'number', required: true },
    { name: 'questionId', type: 'text', required: true },
    { name: 'typed', type: 'text', required: true, maxLength: 80 },
    { name: 'why', type: 'textarea', maxLength: 500 },
    { name: 'status', type: 'select', options: ['open', 'accepted', 'rejected'], required: true, defaultValue: 'open', index: true },
    { name: 'acceptedPerson', type: 'text', admin: { description: 'personId to sign them, when accepting. Add the person to the question\'s answers first.' } },
  ],
})

/**
 * A closed day played late, as a past day. It counts for nothing: no table, profile, percentage, story or league
 * screen reads this collection, which is why it is not `day-results`. Only the `/quiz/past` actions write it. The
 * whole game is one row: `questionIds` freezes the five when it starts, `signings` holds each question served and
 * what was signed, and the totals are copies of them.
 */
export const pastPlaysCollection = ownedCollection({
  slug: 'past-plays',
  writes: 'server',
  admin: { defaultColumns: ['day', 'owner', 'totalSpend', 'finished'] },
  indexes: [{ fields: ['owner', 'day'], unique: true }],
  fields: [
    { name: 'day', type: 'text', required: true, index: true },
    { name: 'questionIds', type: 'json', required: true },
    { name: 'signings', type: 'json' },
    { name: 'startedAt', type: 'date', required: true },
    { name: 'totalSpend', type: 'number', required: true, defaultValue: 0 },
    { name: 'panicBuys', type: 'number', required: true, defaultValue: 0 },
    { name: 'totalTimeMs', type: 'number', required: true, defaultValue: 0 },
    { name: 'answered', type: 'number', required: true, defaultValue: 0 },
    { name: 'finished', type: 'checkbox', required: true, defaultValue: false },
    { name: 'finishedAt', type: 'date' },
  ],
})
