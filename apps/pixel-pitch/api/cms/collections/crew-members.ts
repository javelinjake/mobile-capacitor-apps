import { ownedCollection } from '@ld/backend'
import { CREW_ROLES } from '@ld/pixel-pitch-core'

/**
 * One player's place in a crew, or their request to join one. Owned by the player, so deleting the account removes
 * it and the player leaves; only the `/crew/...` actions write it. A member who leaves, or is removed, keeps the row
 * with `leftAt` set: it is how the one-change-a-week rule knows when they last left.
 */
export const crewMembersCollection = ownedCollection({
  slug: 'crew-members',
  writes: 'server',
  admin: { defaultColumns: ['crew', 'owner', 'status', 'role', 'since', 'leftAt'] },
  indexes: [{ fields: ['crew', 'status'] }],
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'status', type: 'select', options: ['member', 'requested'], required: true, defaultValue: 'member', index: true },
    { name: 'role', type: 'select', options: [...CREW_ROLES], required: true, defaultValue: 'member' },
    // When they joined, or when they asked to.
    { name: 'since', type: 'date', required: true },
    { name: 'leftAt', type: 'date', index: true },
    // Why the membership ended: they left (counts towards one change a week) or were removed (does not).
    { name: 'ended', type: 'select', options: ['left', 'removed'] },
    // Their line-up score when the crew last looked, for the crew's strength.
    { name: 'lineupScore', type: 'number', required: true, defaultValue: 0 },
    // The owner while the membership is active, empty otherwise: unique, so the database itself refuses a second
    // active crew for one player, whatever the actions get wrong.
    { name: 'activeOwner', type: 'number', unique: true, index: true, admin: { readOnly: true } },
  ],
})
