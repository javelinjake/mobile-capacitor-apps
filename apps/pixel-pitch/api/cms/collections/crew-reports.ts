import { ownedCollection } from '@ld/backend'
import { CREW_REPORT_REASONS } from '@ld/pixel-pitch-core'

/**
 * A player's report of a crew (its name or motto, a member's club name, cheating or anything else), for the admins to
 * look at in the Payload admin. Owned by the player who made it, who alone can read it besides the admins; only the
 * `/crew/report` action writes it. The names are copied as they were, in case they change before anyone looks.
 */
export const crewReportsCollection = ownedCollection({
  slug: 'crew-reports',
  writes: 'server',
  admin: { useAsTitle: 'crewName', defaultColumns: ['crewName', 'reason', 'clubName', 'status', 'createdAt'] },
  fields: [
    { name: 'crew', type: 'relationship', relationTo: 'crews', required: true, index: true },
    { name: 'crewName', type: 'text', required: true },
    { name: 'reason', type: 'select', options: [...CREW_REPORT_REASONS], required: true },
    // The member reported, by membership, and their club's name then.
    { name: 'member', type: 'relationship', relationTo: 'crew-members' },
    { name: 'clubName', type: 'text' },
    { name: 'note', type: 'textarea', maxLength: 300 },
    { name: 'status', type: 'select', options: ['open', 'dealt-with', 'no-action'], required: true, defaultValue: 'open', index: true },
  ],
})
