import type { SightId } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../../types'
import type { Sight } from '@/game/crossing'
import { GOES_BY } from '@ld/little-fixing-core'
import { paintSight, SIGHT_PICTURE } from '../../../art/villages/nether-creak/sights'

/** Whatever goes by on the water while you are on the ferry: where on the pond, and which way it goes. */

/**
 * All of it is on the near side of the ferry, clear of the bunting, and about half way over as you are. `x` is where the
 * middle of it is as it comes, then its feet, and how far it goes before it has gone. `turns` is the seconds
 * between its two pictures.
 */
interface Way { x: number, feet: number, goes: number, turns: number }

const WAYS: Record<SightId, Way> = {
  'ducklings': { x: 373, feet: 258, goes: -96, turns: 0.45 },
  'fish': { x: 321, feet: 258, goes: 34, turns: 0.9 },
  'paper-boat': { x: 305, feet: 258, goes: 74, turns: 0.8 },
  'heron': { x: 335, feet: 258, goes: 0, turns: 2.1 },
  'dragonfly': { x: 298, feet: 254, goes: 92, turns: 0.12 },
  'hat': { x: 363, feet: 258, goes: -70, turns: 0.8 },
  'leaves': { x: 301, feet: 258, goes: 86, turns: 0.9 },
  'robin': { x: 317, feet: 258, goes: 44, turns: 1.1 },
  'moon': { x: 335, feet: 258, goes: 0, turns: 0.7 },
  'otter': { x: 359, feet: 258, goes: -60, turns: 1 },
  'printed-duck': { x: 309, feet: 258, goes: 66, turns: 0.7 },
  'teapot': { x: 355, feet: 258, goes: -50, turns: 0.9 },
  'petals': { x: 298, feet: 258, goes: 92, turns: 0.9 },
}

/** Seconds to come out of nowhere, and to go back there. */
const FADES = 0.8

const shown = ({ sight }: Pick<Moment, 'sight'>): Sight | null => sight ?? null

export const goingBy: Sprite = {
  name: 'going-by',
  layer: 'floor',
  x: -SIGHT_PICTURE.width / 2,
  feet: 0,
  looks: paintSight,
  now: (moment) => {
    const sight = shown(moment)
    return sight && `${sight.id}/${Math.floor(sight.since / WAYS[sight.id].turns) % 2}`
  },
  at: (moment) => {
    const sight = shown(moment)
    if (!sight)
      return { x: 0, y: 0 }
    const { x, feet, goes } = WAYS[sight.id]
    return { x: Math.round(x + goes * sight.since / GOES_BY), y: feet }
  },
  alpha: (moment) => {
    const { since } = shown(moment) ?? { since: 0 }
    return Math.max(0, Math.min(1, since / FADES, (GOES_BY - since) / FADES))
  },
}
