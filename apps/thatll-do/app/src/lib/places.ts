/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const FIELDS = '/fields'
export const KENNEL = '/kennel'
export const SETTINGS = '/settings'
export const TRIAL = '/trial'
export const TRIAL_GO = '/trial/go'

export const fieldPlace = (id: number) => `/field/${id}`

/** Where No ads was offered from, which is all the game counts about it. */
export const OFFERED_FROM = ['neighbour', 'settings', 'kennel'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

export const noAdsPlace = (from: OfferedFrom) => `/no-ads?from=${from}`
