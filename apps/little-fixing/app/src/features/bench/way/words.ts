import type { Knack, Lay, WayState } from '@ld/little-fixing-core'
import { layAloud, LAYS, lying, partWords } from '@ld/little-fixing-core'

/** Everything the page about which way up says. It tells you what is there to see, and bending one tells you the rest. */

export const TITLE = 'Which way up?'

/** Before you have touched it. */
const BEFORE: Record<Knack, string> = {
  new: 'The one that’s lit is right. That’s just this once, to show you.',
  learning: 'Turn it, and put it down. The arrow is how it gets pulled.',
  hint: 'You’ve a feel for this now. It’s one of the ones that are lit.',
  usual: 'You know how this goes. Or it’s one of the ones that are lit.',
}

/** Once it is down. */
const LIES = {
  across: 'The layers are piled along the arrow. A pull would part them.',
  propped: 'It runs with the arrow, but it hangs over nothing. Props take a third longer.',
  easy: 'The layers run with the arrow, and it all sits on the bed.',
} as const

/** Once you have bent one. */
const BENT = {
  holds: 'It bends, and it springs back. It holds.',
  propped: 'It springs back. It holds, but it still needs its props.',
  snaps: 'Ping! It came apart between two layers.',
} as const

export function sayingFor({ way, lay, bent }: Pick<WayState, 'way' | 'lay' | 'bent'>, knack: Knack, isBent: boolean): string {
  if (lay === null)
    return BEFORE[knack]
  const { holds, needsProps } = lying(way, lay)
  if (isBent && bent.includes(lay))
    return !holds ? BENT.snaps : needsProps ? BENT.propped : BENT.holds
  return !holds ? LIES.across : needsProps ? LIES.propped : LIES.easy
}

export const LONGEST = [...Object.values(BEFORE), ...Object.values(LIES), ...Object.values(BENT)]
  .reduce((longest, words) => words.length > longest.length ? words : longest)

/** Under the name of each, once you know: it is a fact by then, so it stays there. */
export function foundOut({ way, bent }: Pick<WayState, 'way' | 'bent'>, lay: Lay): string | null {
  if (!bent.includes(lay))
    return null
  const { holds, needsProps } = lying(way, lay)
  return !holds ? 'snaps' : needsProps ? 'props' : 'holds'
}

/** For anybody who cannot see it. */
export function pictureOf({ way, lay }: Pick<WayState, 'way' | 'lay'>, part: string): string {
  return lay === null
    ? `${partWords[part]!.thing}: ${partWords[part]!.carry}, over the printer’s bed. It gets pulled along its ${way.pull}. There are ${LAYS.length} ways to lay it down.`
    : layAloud(way, lay)
}
