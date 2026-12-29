import type { MarketDay } from './new-day'
import type { Comforts } from './play'
import type { Day, Happened, Move, Sale } from './types'
import type { StallView } from './view'
import { newDay } from './new-day'
import { play } from './play'
import { lookAtDay } from './view'

declare const inside: unique symbol

/**
 * A market day as everything outside this package sees it: something to keep, play and look at, but not look into.
 * Everybody’s top price is in there, and TypeScript will not let a screen read it. `lookAt` is the only way to see a day,
 * and what it gives back has no top in it.
 */
export interface SealedDay { readonly [inside]: 'a market day' }

export const seal = (day: Day) => day as unknown as SealedDay
export const unseal = (day: SealedDay) => day as unknown as Day

export const startDay = (morning: MarketDay): SealedDay => seal(newDay(morning))

export function playDay(day: SealedDay, move: Move, comforts?: Comforts): { day: SealedDay, happened: Happened } {
  const after = play(unseal(day), move, comforts)
  return { day: seal(after.day), happened: after.happened }
}

export const lookAt = (day: SealedDay): StallView => lookAtDay(unseal(day))

export const salesOf = (day: SealedDay): readonly Sale[] => unseal(day).sold
