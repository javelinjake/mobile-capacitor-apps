import { ownedCollection } from '@ld/backend'

/**
 * A club's week in the All-Comers Cup, one per club per week. Only the server writes it (`/cup/all-comers/...`). It
 * keeps the cup line-up as it was last saved (formation, players, names, bonus and its strength), which other clubs
 * meet; the run (wins, defeats, ties); the entries already met (`met`, never shown to anyone); the opponent drawn for
 * the next tie (`next`); and the club's look,
 * so the board is one query. The board answers only the public parts: club name, crest, kit, wins and defeats.
 */
export const cupEntriesCollection = ownedCollection({
  slug: 'cup-entries',
  writes: 'server',
  admin: { defaultColumns: ['week', 'clubName', 'wins', 'losses', 'strength', 'claimed'] },
  indexes: [{ fields: ['owner', 'week'], unique: true }, { fields: ['week', 'strength'] }],
  fields: [
    { name: 'week', type: 'number', required: true, index: true },
    { name: 'clubName', type: 'text', required: true },
    { name: 'crest', type: 'number', required: true },
    { name: 'kitPrimary', type: 'text', required: true },
    { name: 'kitSecondary', type: 'text', required: true },
    { name: 'formation', type: 'text', required: true },
    { name: 'players', type: 'json', required: true },
    { name: 'names', type: 'json', required: true },
    { name: 'bonus', type: 'number', required: true, defaultValue: 0 },
    { name: 'strength', type: 'number', required: true },
    { name: 'wins', type: 'number', required: true, defaultValue: 0 },
    { name: 'losses', type: 'number', required: true, defaultValue: 0 },
    { name: 'ties', type: 'json', required: true },
    // The entries this one has met, so no club is met twice in a week.
    { name: 'met', type: 'json', required: true },
    // The opponent drawn for the next tie (`{ round, entryId, opponent }`), drawn on entering and after each tie and
    // played as drawn, so the player can see who is next. Only its public parts are ever answered.
    { name: 'next', type: 'json' },
    { name: 'claimed', type: 'checkbox', defaultValue: false },
  ],
})
