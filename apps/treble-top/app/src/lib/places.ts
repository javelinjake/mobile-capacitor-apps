/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const FIRST = '/first'
export const RUN = '/run'
export const TONIGHT = '/tonight'
export const TONIGHTS_RUN = '/tonight/run'
export const CABINET = '/cabinet'
export const ALL_MATS = '/mats'
export const SETTINGS = '/settings'

/** Where the game was offered from, which is all it counts about that. `door` is the last pub’s, after the free ones. */
export const OFFERED_FROM = ['door', 'tonight', 'settings'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

export const unlockPlace = (from: OfferedFrom) => `/unlock?from=${from}`
/** The throw again, from Settings, going back there after. */
export const WARM_UP_AGAIN = `${FIRST}?again=1`
