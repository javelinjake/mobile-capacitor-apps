import type { Feed } from '../starter/types'
import { kitchenFeels } from '../kitchen'
import { HOUR } from '../numbers'
import { isExtraWater } from '../starter/changes'
import { hoursToDouble } from '../starter/state'
import { aboutHowLong } from './times'

export const FLOUR_WORDS = ['Half a spoon', 'One spoon', 'One and a half', 'Two spoons', 'Two and a half', 'Three spoons', 'Three and a half', 'A great heap'] as const
export const WATER_WORDS = ['A few drops', 'Half a splash', 'Most of a splash', 'One splash', 'A splash and a half', 'Two splashes', 'A good glug', 'A right soaking'] as const

/** Under the water slider. It says so once there is enough for the two bakes that want it. */
export const waterHint = (water: number) => isExtraWater(water) ? 'Extra water. Good for pizza.' : 'Wetter means bubblier'

const KITCHEN = { cold: 'Your kitchen’s cold today.', usual: 'Your kitchen’s about right today.', warm: 'Your kitchen’s warm today.' } as const

/** "Your kitchen’s cold today. He’ll take about seven hours." */
export function feedingGuess(feed: Feed, warmth: number, pace: number): string {
  return `${KITCHEN[kitchenFeels(warmth)]} He’ll take ${aboutHowLong(hoursToDouble(feed, warmth) * HOUR * pace)}.`
}
