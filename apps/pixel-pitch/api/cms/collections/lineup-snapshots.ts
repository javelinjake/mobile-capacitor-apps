import { ownedCollection } from '@ld/backend'

/**
 * A player's line-up as it stood from `at` (the server's time) until their next snapshot: the formation, each slot's
 * fielded player (rating, positions, nation, album team), the names and the album bonus. Written by `saveClub` only
 * when an action changes the fielded side. The crew games play a kick-off with the snapshot in force at that moment.
 * The daily cleanup prunes old ones, always keeping each player's newest.
 */
export const lineupSnapshotsCollection = ownedCollection({
  slug: 'lineup-snapshots',
  writes: 'server',
  admin: { defaultColumns: ['owner', 'at', 'formation', 'score'] },
  indexes: [{ fields: ['owner', 'at'] }],
  fields: [
    { name: 'at', type: 'date', required: true, index: true },
    { name: 'formation', type: 'text', required: true },
    { name: 'players', type: 'json', required: true },
    { name: 'names', type: 'json', required: true },
    { name: 'bonus', type: 'number', required: true, defaultValue: 0 },
    // The line-up score it plays at, for the crew screens without working it out again.
    { name: 'score', type: 'number', required: true },
  ],
})
