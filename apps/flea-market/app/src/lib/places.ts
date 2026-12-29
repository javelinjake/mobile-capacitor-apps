/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const STALL = '/stall'
export const HALL = '/hall'
/** The day all twelve are done. */
export const DOORS = '/doors'
export const NOTEBOOK = '/notebook'
export const FOUND = '/found'
export const SUNDAYS = '/sundays'
export const SUNDAY_STALL = '/sundays/stall'
export const SETTINGS = '/settings'

/** Where an invite to a Sunday table lands: the form to join, with the code already in it. */
const INVITED_BY = 'table'
export const joinPlace = (code: string) => `${SUNDAYS}?${INVITED_BY}=${encodeURIComponent(code)}`
export const readInvite = (address: URLSearchParams) => address.get(INVITED_BY)

/** Where the game was offered from, which is all it counts about that. `job` is by itself, after the free ones. */
export const OFFERED_FROM = ['job', 'hall', 'sunday', 'settings'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

export const unlockPlace = (from: OfferedFrom) => `/unlock?from=${from}`
