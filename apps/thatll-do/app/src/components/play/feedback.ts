import type { Field, Flock } from '@ld/thatll-do-core'
import { countPanicked } from '@ld/thatll-do-core'

/** What the player should feel and hear, worked out from the flock. What is done about it is in use-play.ts. */

/**
 * The dog is on top of this many of them, or this share of a small flock. Running straight at a bunch catches ten to
 * twenty of them; herding them well hardly ever catches six.
 */
const SCATTER = 6
const SCATTER_SHARE = 0.3
/** One sheep shying away is never a scatter. */
const SCATTER_AT_LEAST = 2
/** One scatter at a time: they have to have settled for this long before there is another. */
const SETTLED_FOR = 2

export interface ScatterWatch {
  /** True at the moment they scatter. */
  look: (flock: Flock, home: number, seconds: number) => boolean
}

/** Notices when the dog charges in. */
export function watchForScatter(): ScatterWatch {
  let settled = SETTLED_FOR
  return {
    look(flock, home, seconds) {
      const isTooClose = countPanicked(flock) >= Math.min(SCATTER, Math.max(SCATTER_AT_LEAST, (flock.count - home) * SCATTER_SHARE))
      if (!isTooClose) {
        settled += seconds
        return false
      }
      const isNew = settled >= SETTLED_FOR
      settled = 0
      return isNew
    },
  }
}

const SHAKES_FOR = 0.38
const SHAKES_BY = 6

/** The ground jumps under them, less and less, for a third of a second. */
export function shakeAt(since: number): { x: number, y: number } | undefined {
  if (since >= SHAKES_FOR)
    return undefined
  const size = SHAKES_BY * (1 - since / SHAKES_FOR) ** 2
  return { x: Math.sin(since * 71) * size, y: Math.cos(since * 93) * size * 0.7 }
}

const DUSK_SHARE = 0.35
/** Seconds left when the clock turns red and an owl calls. */
export const LATE = 15

/** How dark it is, from 0 to 1. The light starts to go with a third of the time left. */
export function duskAt(flock: Flock, seconds: number | null): number {
  if (seconds === null)
    return 0
  return Math.min(1, Math.max(0, 1 - (seconds - flock.seconds) / (seconds * DUSK_SHARE)))
}

const GLIDES_FOR = 0.9
const STARTS_CLOSER = 0.22

/** The camera starts close to the dog and pulls back until the whole field is in it. */
export function closerAt(since: number): number {
  const left = Math.max(0, 1 - since / GLIDES_FOR)
  return STARTS_CLOSER * left * left * (3 - 2 * left)
}

/** The line at the bottom while the field is being played. */
export function noteFor({ count, home, ram }: { count: number, home: number, ram: boolean }): string {
  const out = count - home
  if (home === 0)
    return ram ? 'Push from behind, not from the side. Where a ram goes, others follow.' : 'Push from behind, not from the side.'
  if (out <= Math.max(3, count * 0.12))
    return out === 1 ? 'One still out. Fetch it, or call it a day?' : `${out} still out. Fetch them, or call it a day?`
  return 'Keep them moving.'
}

/** Whether there is a ram in the field. */
export const hasRam = ({ kind }: Flock, ram: number) => kind.includes(ram)

/** How far the field is from the middle of the screen, for a sound at the gate. */
export const gatePan = ({ gate: [from, to], width }: Field) => ((from + to) / width - 1) * 0.8
