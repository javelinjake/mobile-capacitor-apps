import type { Village } from '../rules/types'
import type { Kind } from './kinds'
import type { Played } from './play'
import type { Summary } from './table'
import type { Walk } from './walks'
import { playThrough } from './play'
import { summarise } from './table'

/**
 * Plays the whole game with the real rules, over and over, and says how it went. Nothing in the app uses this: it is for
 * reading after a price, a time or a map has changed. `pnpm simulate` prints it.
 */
export * from './activities'
export * from './business'
export * from './diary'
export * from './kinds'
export * from './map-walks'
export * from './play'
export * from './table'
export * from './targets'
export * from './trips'
export * from './walks'
export * from './year'

/** One kind of player, once in each of this many villages. */
export const playAll = (village: Village, walk: Walk, kind: Kind, games: number): Played[] => Array.from({ length: games }, (_, seed) => playThrough(village, walk, kind, seed + 1))

export const simulate = (village: Village, walk: Walk, kind: Kind, games: number): Summary => summarise(village, kind, playAll(village, walk, kind, games))
