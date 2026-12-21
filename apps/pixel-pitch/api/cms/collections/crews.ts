import type { GroupScope } from '@ld/backend'
import { groupCollection } from '@ld/backend'
import { CREW_JOIN_MODES } from '@ld/pixel-pitch-core'

/** Who is in a crew: an accepted membership not yet ended. Requests and past members do not count. */
export const CREW_GROUP: GroupScope = {
  memberships: 'crew-members',
  membershipField: 'crew',
  groupField: 'id',
  active: { and: [{ status: { equals: 'member' } }, { leftAt: { exists: false } }] },
}

/**
 * A crew: up to 20 players who play the weekly crew games together. It belongs to the crew, not to one player:
 * members read it, and only the `/crew/...` actions write it. Who is in it lives in `crew-members`. `members` and
 * `strength` are copies the actions keep up to date, so the finder is one query. A crew whose last member leaves is
 * closed: kept, but out of the finder, with its name freed.
 */
export const crewsCollection = groupCollection({
  slug: 'crews',
  group: CREW_GROUP,
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'members', 'strength', 'joinMode', 'createdAt'] },
  indexes: [{ fields: ['joinMode', 'members'] }],
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 40 },
    // The name without case or punctuation, so no two open crews look alike.
    { name: 'nameKey', type: 'text', required: true, unique: true, index: true },
    { name: 'motto', type: 'text', maxLength: 120 },
    { name: 'crest', type: 'number', required: true, min: 0 },
    { name: 'kitPrimary', type: 'text', required: true },
    { name: 'kitSecondary', type: 'text', required: true },
    { name: 'joinMode', type: 'select', options: [...CREW_JOIN_MODES], required: true, defaultValue: 'open' },
    { name: 'inviteCode', type: 'text', required: true, unique: true, index: true },
    { name: 'members', type: 'number', required: true, defaultValue: 0 },
    { name: 'strength', type: 'number', required: true, defaultValue: 0 },
    { name: 'closedAt', type: 'date', admin: { description: 'Set when the last member left. A closed crew is out of the finder.' } },
    // The Super Computer's Mark the crew plays next: one up each week it is beaten.
    { name: 'superMark', type: 'number', required: true, defaultValue: 1, min: 1 },
    { name: 'treasury', type: 'number', required: true, defaultValue: 0, min: 0, admin: { description: 'Coins the members have given, in all. Only the treasury action changes it.' } },
  ],
})
