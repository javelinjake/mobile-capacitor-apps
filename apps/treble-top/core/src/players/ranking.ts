import type { MatId } from '../mats/types'
import type { Picker } from './players'

/**
 * How much each mat helps a regular, best first, as measured by `pnpm --filter @ld/treble-top-core simulate mats`.
 * Somebody choosing well takes the best one offered. Copycat is only as good as what it copies, so it isn’t here.
 */
export const BEST_FIRST: readonly MatId[] = [
  'low',
  'fat',
  'hat',
  'again',
  'odd',
  'seven',
  'warm',
  'bull',
  'even',
  'twin',
  'change',
  'rim',
  'slow',
  'golden',
  'last',
  'ton',
  'pair',
  'red',
  'lock',
  'chalk',
  'clock',
  'spare',
  'house',
  'free',
  'trouble',
  'straight',
  'finish',
  'slate',
  'magnet',
  'doubles',
  'dog',
  'heavy',
  'market',
  'swap',
  'regular',
  'boomerang',
  'shanghai',
  'wind',
  'bubble',
]

export const pickTheBest: Picker = ({ offer }) => BEST_FIRST.find(id => offer.includes(id)) ?? offer[0]!
