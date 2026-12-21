import { ownedCollection } from '@ld/backend'

/**
 * A club's week on one Gauntlet ladder, one row per club, week and ladder. Only the server writes it
 * (`/game/gauntlet/...`), in the same transaction as the club. It keeps the run (the rung to play next, where the week
 * started, the winless count, matches played, when the highest rung was cleared), the match in play, with its
 * result already decided, so a finish can only add the moment, and the last match settled. `best` (the highest rung
 * cleared) and `clearedAt` order the weekly tables; the club's look is copied in so a table is one query. A table
 * answers only the public parts.
 */
export const gauntletRunsCollection = ownedCollection({
  slug: 'gauntlet-runs',
  writes: 'server',
  admin: { defaultColumns: ['week', 'ladder', 'clubName', 'best', 'played'] },
  indexes: [{ fields: ['owner', 'week', 'ladder'], unique: true }, { fields: ['week', 'ladder', 'best'] }],
  fields: [
    { name: 'week', type: 'number', required: true, index: true },
    { name: 'ladder', type: 'text', required: true },
    { name: 'clubName', type: 'text', required: true },
    { name: 'crest', type: 'number', required: true },
    { name: 'kitPrimary', type: 'text', required: true },
    { name: 'kitSecondary', type: 'text', required: true },
    { name: 'rung', type: 'number', required: true },
    { name: 'start', type: 'number', required: true },
    { name: 'best', type: 'number', required: true, defaultValue: 0 },
    { name: 'winless', type: 'number', required: true, defaultValue: 0 },
    { name: 'played', type: 'number', required: true, defaultValue: 0 },
    // Server time (ms) the highest rung was cleared: ties on a table go to whoever got there first.
    { name: 'clearedAt', type: 'number' },
    // The match in play (`GauntletMatch`), or null between matches. Its result is decided; never shown to others.
    { name: 'match', type: 'json' },
    // The last match settled (`GauntletSettled`): an app whose finish answer was lost shows it from here.
    { name: 'last', type: 'json' },
  ],
})
