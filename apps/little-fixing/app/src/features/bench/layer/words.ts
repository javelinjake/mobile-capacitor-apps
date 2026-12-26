import type { Corner, LayerState } from '@ld/little-fixing-core'
import { paperAt } from '@ld/little-fixing-core'

/** Everything the pages about the first layer say. */

export const TITLE = 'The first layer'

export type LineSaying = 'waiting' | 'laying' | 'neat' | 'fine' | 'lost'

const LINE: Record<Exclude<LineSaying, 'waiting'>, string> = {
  laying: 'Keep it flat, like an envelope.',
  neat: 'Flat as an envelope, all the way along.',
  fine: 'It’s a bit wavy, but it’s stuck. That’ll do.',
  lost: 'It’s coming up off the bed.',
}
const HOW = 'Hold to lower the nozzle, let go to raise it, and lay it flat.'
const WHERE = 'Hold to lower the nozzle, let go to raise it, and stay on the lit line.'

export function lineSaying(saying: LineSaying, { isShown }: Pick<LayerState, 'isShown'>): string {
  return saying === 'waiting' ? isShown ? WHERE : HOW : LINE[saying]
}
export const LONGEST_LINE = WHERE

export const CORNER_NAMES = ['Back left', 'Back right', 'Front left', 'Front right'] as const

export const PAPER = { loose: 'Loose', drags: 'Just drags', stuck: 'Stuck' } as const
const PAPER_SAYS = {
  loose: 'the paper slides about. Turn it up.',
  drags: 'the paper just drags. That’s the one.',
  stuck: 'the paper’s stuck. Turn it down.',
} as const

const TURN_EACH = 'Turn each knob until the paper just drags.'
const PRESS_LIT = 'Press the lit ones until the paper just drags.'
const ALL_FOUR = 'All four just drag. It’ll go down flat.'

/** What the paper is doing at the corner you last turned, or where to start. */
export function cornersSaying(corners: readonly Corner[], last: number | null, isShown: boolean): string {
  if (last === null)
    return isShown ? PRESS_LIT : TURN_EACH
  if (corners.every(corner => paperAt(corner) === 'drags'))
    return ALL_FOUR
  return `${CORNER_NAMES[last]}: ${PAPER_SAYS[paperAt(corners[last]!)]}`
}
export const LONGEST_CORNERS = `Front right: ${PAPER_SAYS.loose}`
