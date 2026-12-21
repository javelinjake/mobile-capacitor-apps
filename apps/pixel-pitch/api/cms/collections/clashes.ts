import { groupCollection } from '@ld/backend'
import { CREW_GROUP } from './crews'

/**
 * One crew's week of the Crew Clash. Members read it; only the `/crew/clash...` actions and the daily job write it.
 * Two real crews have a record each, with the same `pairKey`; the one marked `home` keeps the pair's duel days, so a
 * duel is drawn and played once for both. A crew playing a ghost or a house crew keeps its own. Each record keeps its
 * own crew's arcade-day goes. The draw names players by their membership id, never their account.
 */
export const clashesCollection = groupCollection({
  slug: 'clashes',
  group: { ...CREW_GROUP, groupField: 'crew' },
  admin: { defaultColumns: ['crew', 'week', 'step', 'opponent', 'status', 'score', 'opponentScore'] },
  indexes: [{ fields: ['crew', 'week'], unique: true }],
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'week', type: 'number', required: true, index: true },
    { name: 'step', type: 'select', options: ['close', 'wide', 'ghost', 'house', 'super'], required: true },
    // The real crew it plays (close, wide), or whose line-ups it plays (ghost).
    { name: 'opponent', type: 'relationship', relationTo: 'crews' },
    { name: 'pairKey', type: 'text', required: true, index: true },
    { name: 'home', type: 'checkbox', required: true, defaultValue: true },
    // The crew as it was paired: a house crew is made to match it.
    { name: 'pairMembers', type: 'number', required: true },
    { name: 'pairStrength', type: 'number', required: true },
    { name: 'pairedAt', type: 'date', required: true },
    // On the home record: the duel days (`Record<weekday, ClashDay>`).
    { name: 'days', type: 'json', required: true, defaultValue: {} },
    // This crew's arcade-day goes (`ClashGoes`).
    { name: 'goes', type: 'json', required: true, defaultValue: {} },
    // When a player last heard their opponent changed line-up, by `weekday:membership`, so a few changes are one push.
    { name: 'nudged', type: 'json', required: true, defaultValue: {} },
    { name: 'status', type: 'select', options: ['open', 'settled'], required: true, defaultValue: 'open' },
    { name: 'score', type: 'number' },
    { name: 'opponentScore', type: 'number' },
    { name: 'result', type: 'select', options: ['win', 'draw', 'loss'] },
    // User ids who have taken their chest.
    { name: 'claimed', type: 'json', required: true, defaultValue: [] },
    { name: 'settledAt', type: 'date' },
  ],
})
