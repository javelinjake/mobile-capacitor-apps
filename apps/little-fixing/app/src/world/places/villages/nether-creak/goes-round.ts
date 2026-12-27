import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '../../types'
import { isMillTurning } from '@ld/little-fixing-core'
import { seenBy } from '../../../cracked'
import { turnsWith } from '../../backwards'

/** Everything in Nether Creak that ever went round is on the end of the one axle. So it all starts together, and it all stops together. */

const WHEEL = 'mill-wheel'

/** The water is on it, and the big gear has not cracked. */
export const isTurning = (save: Save): boolean => isMillTurning(seenBy(WHEEL, save))

/** Something was mended for good this morning or before: people have had the night to do something about it. */
export function sinceMorning(part: string) {
  return ({ save }: Pick<Moment, 'save'>): boolean => {
    const fitted = save.fitted[part]
    return fitted !== undefined && fitted.day < save.day
  }
}

/** The same, for one with a look of its own while its part is out. */
export const isGearIn = (save: Save): boolean => seenBy(WHEEL, save).fitted[WHEEL] !== undefined

/** `going` and which frame, the other way round if that is how the big gear went in. Otherwise whatever it is like when it has stopped. */
export function withTheWheel(looks: number, seconds: number, stopped: string) {
  return (moment: Pick<Moment, 'now' | 'isCalm' | 'save'>): string =>
    isTurning(moment.save) ? `going/${turnsWith(WHEEL, moment, looks, seconds)}` : stopped
}
