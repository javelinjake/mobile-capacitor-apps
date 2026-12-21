/** The quiz categories the host can choose, in the order shown. `mixed` is every category at once (the default). */
export const CATEGORIES = [
  { id: 'general', title: 'General knowledge' },
  { id: 'geography', title: 'Geography' },
  { id: 'music', title: 'Music' },
  { id: 'film', title: 'Film and TV' },
  { id: 'food', title: 'Food and drink' },
  { id: 'science', title: 'Science' },
] as const

export const MIXED = { id: 'mixed', title: 'Mixed' } as const

/** Words for a category id, including `mixed` and the single-topic packs. */
export function categoryTitle(id: string): string {
  return [MIXED, ...CATEGORIES].find(item => item.id === id)?.title ?? id
}
