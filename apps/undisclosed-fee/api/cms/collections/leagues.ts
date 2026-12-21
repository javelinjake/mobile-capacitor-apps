import type { GroupScope } from '@ld/backend'
import { groupCollection, ownedCollection } from '@ld/backend'

/** Who is in a league: a membership not yet ended. */
export const LEAGUE_GROUP: GroupScope = {
  memberships: 'league-members',
  membershipField: 'league',
  groupField: 'id',
  active: { leftAt: { exists: false } },
}

/** A private league. Members read it; only the `/league` actions write it. `members` is a copy for the lists. */
export const leaguesCollection = groupCollection({
  slug: 'leagues',
  group: LEAGUE_GROUP,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'members', 'inviteCode', 'createdAt'] },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 30 },
    { name: 'inviteCode', type: 'text', required: true, unique: true, index: true },
    { name: 'members', type: 'number', required: true, defaultValue: 0 },
    // Never required: a relationship to another user's row must let that user delete their account (it empties).
    { name: 'createdBy', type: 'relationship', relationTo: 'users' },
    { name: 'closedAt', type: 'date' },
  ],
})

/** One player's place in a league. Owned by the player, so deleting the account takes them out of every league. */
export const leagueMembersCollection = ownedCollection({
  slug: 'league-members',
  writes: 'server',
  admin: { defaultColumns: ['league', 'owner', 'role', 'since', 'leftAt'] },
  indexes: [{ fields: ['league', 'leftAt'] }],
  fields: [
    { name: 'league', type: 'relationship', relationTo: 'leagues', required: true, index: true },
    { name: 'role', type: 'select', options: ['admin', 'member'], required: true, defaultValue: 'member' },
    { name: 'since', type: 'date', required: true },
    { name: 'leftAt', type: 'date', index: true },
  ],
})

/** A settled week: the final table and the winners, kept for the weekly result and the all-time records. */
export const leagueWeeksCollection = groupCollection({
  slug: 'league-weeks',
  group: { ...LEAGUE_GROUP, groupField: 'league' },
  admin: { defaultColumns: ['league', 'week'] },
  indexes: [{ fields: ['league', 'week'], unique: true }],
  fields: [
    { name: 'league', type: 'relationship', relationTo: 'leagues', required: true, index: true },
    { name: 'week', type: 'text', required: true },
    { name: 'table', type: 'json', required: true },
    { name: 'winners', type: 'json', required: true },
  ],
})

/** An emoji on a mate's answer in the reveal. One per player per answer per league; tapping again changes or clears it. */
export const reactionsCollection = ownedCollection({
  slug: 'reactions',
  writes: 'server',
  indexes: [{ fields: ['owner', 'signing', 'league'], unique: true }, { fields: ['league', 'day'] }],
  fields: [
    { name: 'league', type: 'relationship', relationTo: 'leagues', required: true },
    // Not required: it empties when the answer's owner deletes their account.
    { name: 'signing', type: 'relationship', relationTo: 'signings' },
    { name: 'day', type: 'text', required: true },
    { name: 'emoji', type: 'text', required: true, maxLength: 16 },
  ],
})

/** "Get your signings in": one nudge per mate per day, so it stays funny. */
export const nudgesCollection = ownedCollection({
  slug: 'nudges',
  writes: 'server',
  indexes: [{ fields: ['owner', 'recipient', 'day'], unique: true }],
  fields: [
    // Not required: it empties when the mate deletes their account.
    { name: 'recipient', type: 'relationship', relationTo: 'users', index: true },
    { name: 'league', type: 'relationship', relationTo: 'leagues', required: true },
    { name: 'day', type: 'text', required: true },
  ],
})
