import type { Corner, Knack, LayerState } from '@ld/little-fixing-core'
import { paperAt, partWords } from '@ld/little-fixing-core'

/** Everything the pages about the first layer say. */

export const titleFor = (part: string) => `The first layer of ${partWords[part]!.carry}`

export type LineSaying = 'waiting' | 'laying' | 'neat' | 'fine' | 'lost'

const LINE: Record<Exclude<LineSaying, 'waiting'>, string> = {
  laying: 'Keep it flat, like an envelope.',
  neat: 'Flat as an envelope, all the way along.',
  fine: 'It’s a bit wavy, but it’s stuck. That’ll do.',
  lost: 'It’s coming up off the bed.',
}
const HOW = 'Hold to bring the nozzle down. Let go, and it comes up.'
const WHERE = 'Hold to bring the nozzle down, let go to bring it up, and keep it on the lit line.'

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

const CORNERS_START: Record<Knack, string> = {
  new: 'Turn each knob until the paper just drags. The lit button is the way to go.',
  learning: 'Turn each knob until the paper under the nozzle just drags.',
  hint: 'Turn each knob until the paper just drags. The lit button is the way to go.',
  usual: 'Turn each knob until the paper just drags. The lit button is the way to go.',
}
const ALL_FOUR = 'All four just drag. It’ll go down flat.'

/** What the paper is doing at the corner you last turned, or where to start. */
export function cornersSaying(corners: readonly Corner[], last: number | null, knack: Knack): string {
  if (last === null)
    return CORNERS_START[knack]
  if (corners.every(corner => paperAt(corner) === 'drags'))
    return ALL_FOUR
  return `${CORNER_NAMES[last]}: ${PAPER_SAYS[paperAt(corners[last]!)]}`
}
export const LONGEST_CORNERS = CORNERS_START.new
