/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const TODAY = '/today'
export const MISSED = '/missed'
export const SETTINGS = '/settings'

/** Where the purchase was offered from, which is all the game counts about it. */
export const OFFERED_FROM = ['home', 'locked-day', 'missed-day', 'cup-final', 'settings'] as const
export type OfferedFrom = typeof OFFERED_FROM[number]

/** A day by its id: one of the twelve ("cup-final"), or a daily grid by its date ("2026-12-24"). */
export const dayPlace = (id: string) => `/day/${id}`
export const playPlace = (id: string) => `/day/${id}/play`
export const reportPlace = (id: string) => `/day/${id}/report`
export const unlockPlace = (from: OfferedFrom) => `/unlock?from=${from}`
