import { ownedCollection } from '@ld/backend'
import { MATCH_COMPETITIONS } from '@ld/pixel-pitch-core'

/**
 * A club's saved matches, one row per match (`reportId`), whatever the competition: both sides as they lined up, the
 * score and what it meant, and the written report with a replay planned for each chance (`MatchReport`). Only the
 * server writes it, in the transaction that settles the match; a played chance that changes the result rewrites the row
 * and raises its `revision`. The newest `matchday.history.keep` are kept, plus favourites. The columns beside `report`
 * are copies of its summary, so a history page is one query.
 */
export const matchReportsCollection = ownedCollection({
  slug: 'match-reports',
  writes: 'server',
  admin: { defaultColumns: ['reportId', 'owner', 'competition', 'goalsFor', 'goalsAgainst', 'revision'] },
  indexes: [{ fields: ['owner', 'reportId'], unique: true }, { fields: ['owner', 'playedAt'] }],
  defaultSort: '-playedAt',
  fields: [
    { name: 'reportId', type: 'text', required: true },
    { name: 'competition', type: 'select', required: true, options: [...MATCH_COMPETITIONS] },
    { name: 'revision', type: 'number', required: true },
    // Server time (ms) of the kick-off: history is newest first.
    { name: 'playedAt', type: 'number', required: true },
    { name: 'opponent', type: 'text', required: true },
    { name: 'goalsFor', type: 'number', required: true },
    { name: 'goalsAgainst', type: 'number', required: true },
    { name: 'result', type: 'select', required: true, options: ['win', 'draw', 'loss'] },
    { name: 'favourite', type: 'checkbox', defaultValue: false, index: true },
    { name: 'report', type: 'json', required: true },
  ],
})
