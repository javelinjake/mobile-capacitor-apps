import type { Save, Showing } from '@ld/little-fixing-core'
import type { MarkLook } from './art/showing'
import type { Moment, Place, Sprite } from './places/types'
import { hasCracked, village, whatShows } from '@ld/little-fixing-core'

/**
 * How a mended thing looks when it did not come out right, and once it has given way.
 *
 * A mistake at the bench shows from the moment it goes in, and the wrong plastic droops from the next morning. It works all
 * the same: `wearOf` says what to draw on it, and `art/showing.ts` draws it, once for all sixty.
 *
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

/** The pools of lamplight there are just now: not one from a lamp that is still to be mended, or has gone out again. */
export const glowsNow = ({ glows }: Pick<Place, 'glows'>, save: Save): Place['glows'] => glows.filter(({ when, breaksWith }) => !when || when(seenBy(breaksWith, save)))

const showingIn = new WeakMap<Save, ReadonlyMap<string, Showing>>()

/** What is wrong with each mended thing that did not come out right. Worked out once for a save, like the ones above. */
function showing(save: Save): ReadonlyMap<string, Showing> {
  const known = showingIn.get(save)
  if (known)
    return known
  const found = new Map(Object.keys(save.fitted).flatMap((id) => {
    const wrong = whatShows(village, save, id)
    return wrong ? [[id, wrong] as const] : []
  }))
  showingIn.set(save, found)
  return found
}

/** What there is to see on something that works, and could have come out better. */
export interface Wear {
  showing: Showing
  look: MarkLook
  /** A loose thing jumps a pixel to one side and back while it rattles. */
  shakes: number
}

/** Seconds from one squeak or rattle to the next, and how long each goes on. */
const EVERY = 2.9
const LASTS = 0.42
const A_SHAKE = 0.07

/** How it shows at this moment, or null when there is nothing wrong with it. When things should be calm, it never moves. */
export function wearOf(part: string | undefined, { save, now, isCalm }: Pick<Moment, 'save' | 'now' | 'isCalm'>): Wear | null {
  const wrong = part && showing(save).get(part)
  if (!wrong)
    return null
  // Two things in one room do not rattle in time with each other.
  const into = (now + part.length * 0.61) % EVERY
  const isLoud = !isCalm && into < LASTS && (wrong === 'too-tight' || wrong === 'too-loose')
  return { showing: wrong, look: isLoud ? 'loud' : 'quiet', shakes: isLoud && wrong === 'too-loose' ? Math.floor(into / A_SHAKE) % 2 * 2 - 1 : 0 }
}

/** How far in from its edges a mark is kept, so that all of it is on the thing. */
const WELL_IN = 7

/** A spot in a room, moved on to the picture it belongs to. You can walk up to some things at one end, or from beside them. */
export function onto(spot: { x: number, y: number }, { left, right, top, bottom }: Record<'left' | 'right' | 'top' | 'bottom', number>) {
  const inside = (at: number, from: number, to: number) => from + WELL_IN > to - WELL_IN ? (from + to) / 2 : Math.min(to - WELL_IN, Math.max(from + WELL_IN, at))
  return { x: inside(spot.x, left, right), y: inside(spot.y, top, bottom) }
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
