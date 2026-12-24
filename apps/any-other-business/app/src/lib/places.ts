import type { RegularId } from '@ld/any-other-business-core'

/** The address of every screen, so no screen has to spell one out. */
export const TITLE = '/'
export const MEETING = '/meeting'
export const ENDINGS_PAGE = '/endings'
export const REGULARS_PAGE = '/regulars'
export const BALLOT = '/ballot'
export const SETTINGS = '/settings'

export const regularPlace = (id: RegularId) => `${REGULARS_PAGE}/${id}`
