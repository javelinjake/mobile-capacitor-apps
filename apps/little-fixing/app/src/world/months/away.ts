import type { Dress } from '../art/kit/months'
import type { Sprite } from '../places/types'
import { areBeesIn } from '@ld/little-fixing-core'

/** What was drawn on a dry day in May, and is somewhere else when it is not one: the sunbeams, the bees. */

const FLIES_IN_THE_SUN = /^(?:bee|butterfly)(?:-|$)/
const IS_SUN = ['sunbeam', 'sunbeams', 'motes', 'sun-square', 'long-shadows']

export function isAway({ name }: Pick<Sprite, 'name'>, { month, weather }: Pick<Dress, 'month' | 'weather'>): boolean {
  const isDull = weather === 'rain' || weather === 'fog' || weather === 'snow'
  if (IS_SUN.includes(name))
    return isDull
  return FLIES_IN_THE_SUN.test(name) && (isDull || areBeesIn(month))
}
