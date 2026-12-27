import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '../../types'
import { leanOf } from '@ld/little-fixing-core'

/** What everything at Great Wobbling asks: how far over is it? */

const WAY = { left: -1, level: 0, right: 1 }

/** From -1, right over to the left, to 1. On its way from one to the other it is anything in between. */
export const tipOf = ({ lean, save }: Pick<Moment, 'lean' | 'save'>): number => Math.max(-1, Math.min(1, lean ?? WAY[leanOf(save)]))

/** How far something slides, or a bubble goes, in whole art pixels. Minus goes the other way, which is up. */
export const slides = (by: number) => (moment: Pick<Moment, 'lean' | 'save'>) => ({ x: Math.round(tipOf(moment) * by), y: 0 })

/** For something with a picture for each way that it hangs: from -2 to 2. */
export const hangsAt = (moment: Pick<Moment, 'lean' | 'save'>): string => String(Math.round(tipOf(moment) * 2) + 0)

/** How hard it goes for the new side, and how soon it stops having gone too far. It is on stilts. */
const PULL = 26
const DRAG = 4.4
/** Longer than this in one go, and it would never settle. */
const LONGEST = 1 / 30

/** How far over the village is, from one picture to the next. It goes past, comes back, and has another think. For ever is there at once. */
export function createLean() {
  let [at, speed] = [0, 0]
  return (save: Pick<Save, 'fitted' | 'seen' | 'day' | 'leans'>, seconds: number): number => {
    const goes = WAY[leanOf(save)]
    if (seconds === Number.POSITIVE_INFINITY || (Math.abs(goes - at) < 0.002 && Math.abs(speed) < 0.01)) {
      ;[at, speed] = [goes, 0]
      return at
    }
    for (let left = Math.min(seconds, 1); left > 0; left -= LONGEST) {
      const step = Math.min(left, LONGEST)
      speed += ((goes - at) * PULL - speed * DRAG) * step
      at += speed * step
    }
    return at
  }
}
