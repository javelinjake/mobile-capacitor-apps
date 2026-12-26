import type { Month } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { Sprite } from '../places/types'
import { areBeesIn } from '@ld/little-fixing-core'

/** What was drawn on a dry day in May, and is somewhere else when it is not one: the sunbeams, the bees, the glow-worms. */

const FLIES_IN_THE_SUN = /^(?:bee|butterfly|swarm)(?:-|$)/
const IS_GLOW_WORM = /^worm-/
/** They go on glowing until somebody notices, which is by the end of September. */
const GLOWS_IN: readonly Month[] = ['May', 'June', 'July', 'August', 'September']
const IS_SUN = ['sunbeam', 'sunbeams', 'motes', 'sun-square', 'long-shadows']

export function isAway({ name }: Pick<Sprite, 'name'>, { month, weather }: Pick<Dress, 'month' | 'weather'>): boolean {
  const isDull = weather === 'rain' || weather === 'fog' || weather === 'snow'
  if (IS_SUN.includes(name))
    return isDull
  if (IS_GLOW_WORM.test(name))
    return weather === 'rain' || !GLOWS_IN.includes(month)
  return FLIES_IN_THE_SUN.test(name) && (isDull || areBeesIn(month))
}
