import { ICON_SIZE } from './art/icons'

/**
 * Picking up a print plays the whole of it over again in a second and a half, on the bed it was made on, and then it hops
 * up over your head. Only a picture: you can walk off or press A all the way through.
 */

/** Seconds. */
export const PRINTS_FOR = 1.5
export const HOPS_FOR = 0.24
const PASS = 0.11
/** Slow to start and quicker as it goes, the way a time lapse always seems to be. */
const eased = (share: number) => share ** 1.35

export type LapseLook
  /** So many rows of it done, and the nozzle this far along its rail, from 0 to 1. */
  = | { does: 'prints', rows: number, along: number }
  /** On its way from the bed to over your head, from 0 to 1, and how high it jumps on the way. */
    | { does: 'hops', share: number, up: number }

/** What it looks like this many seconds after you picked it up, or null once it is in your hands. */
export function lapseAt(since: number): LapseLook | null {
  if (since < 0 || since >= PRINTS_FOR + HOPS_FOR)
    return null
  if (since < PRINTS_FOR) {
    const into = since % (PASS * 2) / PASS
    return { does: 'prints', rows: Math.min(ICON_SIZE, Math.floor(eased(since / PRINTS_FOR) * ICON_SIZE) + 1), along: into < 1 ? into : 2 - into }
  }
  const share = (since - PRINTS_FOR) / HOPS_FOR
  return { does: 'hops', share, up: Math.sin(share * Math.PI) * 9 }
}
