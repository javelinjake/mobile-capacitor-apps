import type { Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../../types'
import { isRattling, isTrainOver } from '@ld/little-fixing-core'
import { paintTrainBelow, TRAIN_OVER } from '../../../art/villages/much-rattling/viaduct'

/** The big one, over the top, on the hour, and what it does to everything underneath. */

/** Its left edge as it comes in at the right, and once the last of it has gone. */
const FROM = 740
const TO = -110 - TRAIN_OVER.width
/** Art pixels a second. It is not stopping. */
const SPEED = 400

const run = { since: Number.NEGATIVE_INFINITY, last: Number.NEGATIVE_INFINITY, isOver: false }

/** Its left edge, or null when there isn't one. With things calm it is simply there, and then it isn't. */
export function trainOverAt({ save, now, isCalm }: Pick<Moment, 'save' | 'now' | 'isCalm'>): number | null {
  const isOver = isTrainOver(save)
  if (isOver !== run.isOver || now < run.last)
    Object.assign(run, { isOver, since: now })
  run.last = now
  if (isCalm)
    return isOver ? 60 : null
  const x = Math.round(FROM - (now - run.since) * SPEED)
  return isOver && x > TO ? x : null
}

/**
 * What you see of a train from the road, where the arches are too high to see on a phone held upright: its shadow going
 * over, and after dark its windows. `leftOf` is where the train is, or null.
 */
export function trainBelow(name: string, leftOf: (moment: Moment) => number | null): Sprite[] {
  return (['shade', 'lights'] as const).map(look => ({
    name: `${name}-${look}`,
    layer: 'floor',
    isLit: look === 'lights',
    x: 0,
    feet: 160,
    looks: { [look]: () => paintTrainBelow(look) },
    now: moment => leftOf(moment) === null ? null : look,
    at: moment => ({ x: Math.round(leftOf(moment) ?? 0), y: 0 }),
    // Its lamps come on as the sun goes.
    alpha: ({ lamps }) => look === 'shade' ? 1 - lamps : 1,
  }))
}

/** For anything loose: up to a pixel each way, while there is something going over, and each of them in its own time. */
export function rattles(late = 0, isLoose: (save: Save) => boolean = () => true) {
  return ({ save, now, isCalm }: Pick<Moment, 'save' | 'now' | 'isCalm'>) => {
    if (isCalm || !isRattling(save) || !isLoose(save))
      return { x: 0, y: 0 }
    const beat = Math.floor(now * 17 + late * 5)
    return { x: beat % 2, y: beat % 3 === 0 ? -1 : 0 }
  }
}

/** The slats, the pond and the arches all go quiet at once. */
export const hasPads = (save: Save) => save.fitted['viaduct-pads'] !== undefined
