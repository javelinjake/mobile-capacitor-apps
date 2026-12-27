import type { Lean, Save } from './types'
import type { Tile } from './walk'

/**
 * Great Wobbling is on stilts, and leans to whichever side you are standing on. So does everything in it that is not
 * screwed down, and your workbench is on a trolley: it rolls after you, and is always on the deck that you are on. Once the
 * big stilt has its braces the village stands still, and the trolley stops by the café for good.
 */

/** The last tile across that is on the left, and the first that is on the right, in the two rooms that lean. The top station is on rock. */
const SIDES: Record<string, { left: number, right: number }> = {
  'great-wobbling': { left: 13, right: 30 },
  'spirit-level': { left: 4, right: 11 },
}

/** The braces are in, and somebody has put a marble down to see. That is done with everybody there, or by itself overnight. */
export function isStandingStill({ fitted, seen, day }: Pick<Save, 'fitted' | 'seen' | 'day'>): boolean {
  const braces = fitted['stilt-braces']
  return braces !== undefined && (braces.day < day || seen.includes('great-wobbling-mended'))
}

/** Which way it leans now. */
export const leanOf = (save: Pick<Save, 'fitted' | 'seen' | 'day' | 'leans'>): Lean => isStandingStill(save) ? 'level' : save.leans

/** You have walked to here. The very same save, unless that tips it. */
export function leansWith(save: Save, room: string, { x }: Tile): Save {
  const sides = SIDES[room]
  if (!sides)
    return save
  const leans: Lean = isStandingStill(save) ? 'level' : x <= sides.left ? 'left' : x >= sides.right ? 'right' : 'level'
  return leans === save.leans ? save : { ...save, leans }
}
