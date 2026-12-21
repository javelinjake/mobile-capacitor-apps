import { ownedCollection } from '@ld/backend'

/**
 * The template app's example data: a note only its author can see, with an offline-safe create. This product's app
 * does not use it. It stays as the one collection players write to directly, which the integration tests
 * (ownership, idempotent create, guest link, account export) need to prove the shared backend in this api.
 */
export const notesCollection = ownedCollection({
  slug: 'notes',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'owner', 'updatedAt'] },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 200 },
    { name: 'body', type: 'textarea', maxLength: 10_000 },
  ],
})
