import type { Month } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { Sprite } from '../places/types'
import { areBeesIn } from '@ld/little-fixing-core'
import { isOvercast, puddlesOn } from '../art/kit/months'

/** What was drawn on a dry day in May, and is somewhere else when it is not one: the sunbeams, the stars, the bees, the glow-worms, the lamps in the puddles. */

const FLIES_IN_THE_SUN = /^(?:bee|butterfly|swarm)(?:-|$)/
const IS_GLOW_WORM = /^worm-/
/** They go on glowing until somebody notices, which is by the end of September. */
const GLOWS_IN: readonly Month[] = ['May', 'June', 'July', 'August', 'September']
/** Lamplight lying in a puddle, which dries up with it. */
const IS_IN_A_PUDDLE = /^puddle-lit-/
/** None of these gets through cloud. */
const IS_IN_THE_SKY = ['sun', 'sunbeam', 'sunbeams', 'motes', 'sun-square', 'long-shadows', 'moon', 'moonlight', 'stars', 'falling-star']

export function isAway({ name }: Pick<Sprite, 'name'>, { month, weather }: Pick<Dress, 'month' | 'weather'>): boolean {
  if (IS_IN_THE_SKY.includes(name))
    return isOvercast({ weather })
  if (IS_GLOW_WORM.test(name))
    return weather === 'rain' || !GLOWS_IN.includes(month)
  if (IS_IN_A_PUDDLE.test(name))
    return puddlesOn({ month, weather }) === 'none'
  return FLIES_IN_THE_SUN.test(name) && (isOvercast({ weather }) || areBeesIn(month))
}
