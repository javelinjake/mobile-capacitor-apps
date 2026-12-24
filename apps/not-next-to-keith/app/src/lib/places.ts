/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const ARCHIVE = '/archive'
export const FAMILY = '/family'
export const SETTINGS = '/settings'

/** Where the purchase was offered from, which is all the game counts about it. */
export const OFFERED_FROM = ['archive', 'missed-day', 'seventh-wedding', 'settings'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

export const weddingPlace = (id: string) => `/wedding/${id}`
export const solvedPlace = (id: string) => `/wedding/${id}/done`
export const venuePlace = (venue: string) => `/archive/${venue}`
export const familyPlace = (person: string) => `/family/${person}`
export const noAdsPlace = (from: OfferedFrom) => `/no-ads?from=${from}`

/** Carried from the table to the solved page, so it celebrates once and not every time it is looked at. */
export interface JustSolved { justSolved: true, newPieces: string[] }

export function readJustSolved(state: unknown): JustSolved | null {
  return typeof state === 'object' && state !== null && 'justSolved' in state ? state as JustSolved : null
}
