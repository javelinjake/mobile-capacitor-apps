import type { PackInfo } from '@ld/roomsnug-core'

/** The packs by name, with no questions in it, so the app can list them (and their locks) without holding an answer. */
export const packList: PackInfo[] = [
  { id: 'starter', title: 'Starter pack', free: true, categories: ['general', 'geography', 'music', 'film', 'food', 'science'] },
  { id: 'football', title: 'Football pack', free: false, categories: ['football'] },
  { id: 'christmas', title: 'Christmas pack', free: false, categories: ['christmas'] },
]
