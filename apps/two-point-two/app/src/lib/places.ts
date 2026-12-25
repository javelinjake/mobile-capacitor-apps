import type { SentResult } from '@ld/two-point-two-core'

/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
/** The five jobs. `next` is where they were going when it turned out they had not seen them. */
export const howPlace = (next?: string) => next === undefined ? '/how' : `/how?${new URLSearchParams({ next })}`
export const SLOW = '/slow'
export const PRACTICE = '/practice'
export const DROP = '/drop'
export const PAST = '/past'
export const TIMES = '/times'
export const SETTINGS = '/settings'

/** Where the purchase was offered from, which is all the game counts about it. */
export type OfferedFrom = 'times' | 'past'

/** A day's stop being played. */
export const dailyPlayPlace = (date: string) => `/daily/${date}`
/** How it went. */
export const stopPlace = (date: string) => `/daily/${date}/result`
export const tablePlace = (date: string) => `/daily/${date}/table`
export const morePlace = (from: OfferedFrom) => `/more?from=${from}`
/** A mate's go at a day's stop. No time is a lost wheel. */
export const resultPlace = ({ name, date, hands, time }: SentResult) => `/result?${new URLSearchParams({ date, hands, time: time === undefined ? 'x' : String(time), name })}`
