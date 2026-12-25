import type { Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './places/types'
import { hasCracked, village } from '@ld/little-fixing-core'

/**
 * A part in the wrong plastic cracks some days later, and what it held together looks broken again until a new one is in.
 * Only that thing goes back. What came of mending it stays: the visitors, the way it opened, the light.
 */

const goneAgain = new WeakMap<Save, ReadonlyMap<string, Save>>()

/** For each part that has cracked, the save as if it had never gone in. Worked out once for a save, not sixty times a second. */
function crackedIn(save: Save): ReadonlyMap<string, Save> {
  const known = goneAgain.get(save)
  if (known)
    return known
  const cracked = new Map(save.asked.filter(id => hasCracked(village, save, id)).map((id) => {
    const { [id]: _gone, ...fitted } = save.fitted
    return [id, { ...save, fitted }]
  }))
  goneAgain.set(save, cracked)
  return cracked
}

/** The save as something that breaks with this part should see it: the very same one, unless that part has cracked. */
export function seenBy(part: string | undefined, save: Save): Save {
  return (part && crackedIn(save).get(part)) || save
}

export interface Pose {
  look: string
  /** Moved by this much, in art pixels. */
  moved: { x: number, y: number }
  alpha: number
}

const STILL = { x: 0, y: 0 }

/** What something looks like at this moment, and where. Null when it is not there, or is a lamp and it is day. */
export function poseOf(sprite: Sprite, moment: Moment): Pose | null {
  if (sprite.isLit && moment.lamps === 0)
    return null
  const save = seenBy(sprite.part ?? sprite.breaksWith, moment.save)
  const isCracked = save !== moment.save
  const now = isCracked && sprite.cracked ? sprite.cracked : sprite.now
  const seen = isCracked && !sprite.cracked ? { ...moment, save } : moment
  const look = now ? now(seen) : Object.keys(sprite.looks)[0]!
  if (look === null)
    return null
  return { look, moved: sprite.at?.(seen) ?? STILL, alpha: (sprite.alpha?.(seen) ?? 1) * (sprite.isLit ? moment.lamps : 1) }
}
