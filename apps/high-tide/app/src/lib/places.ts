/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const BEACHES = '/beaches'
export const TODAY = '/today'
export const PAST = '/today/past'
export const SETTINGS = '/settings'

/** Where the purchase was offered from, which is all the game counts about it. */
export const OFFERED_FROM = ['beaches', 'after-ad', 'past', 'link'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

export const beachPlace = (id: string) => `/beach/${id}`
export const beachClipPlace = (id: string) => `/beach/${id}/clip`
/** In a link sent to somebody: it opens the beach whether or not they have got that far. */
export const beachFromAMatePlace = (id: string) => `/beach/${id}?mate=1`
export const dailyPlace = (date: string) => `/today/${date}`
export const dailyPlayPlace = (date: string) => `/today/${date}/play`
export const dailyClipPlace = (date: string) => `/today/${date}/clip`
export const morePlace = (from: OfferedFrom) => `/more?from=${from}`
/** A mate's go at a daily beach. */
export const resultPlace = ({ name, date, digging }: { name: string, date: string, digging: string }) => `/result?${new URLSearchParams({ date, name, digging })}`
