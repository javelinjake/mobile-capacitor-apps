import type { Moment } from '../../types'
import { leanOf } from '@ld/little-fixing-core'

/** What everything at Great Wobbling asks: how far over is it? */

const WAY = { left: -1, level: 0, right: 1 }

/** From -1, right over to the left, to 1. On its way from one to the other it is anything in between. */
export const tipOf = ({ lean, save }: Pick<Moment, 'lean' | 'save'>): number => lean ?? WAY[leanOf(save)]

/** How far something slides, or a bubble goes, in whole art pixels. Minus goes the other way, which is up. */
export const slides = (by: number) => (moment: Pick<Moment, 'lean' | 'save'>) => ({ x: Math.round(tipOf(moment) * by), y: 0 })

/** For something with a picture for each way that it hangs: from -2 to 2. */
export const hangsAt = (moment: Pick<Moment, 'lean' | 'save'>): string => String(Math.round(tipOf(moment) * 2) + 0)
