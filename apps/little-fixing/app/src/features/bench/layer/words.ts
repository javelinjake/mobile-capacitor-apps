import type { Corner, LayerState, NozzleHeight } from '@ld/little-fixing-core'
import { paperAt } from '@ld/little-fixing-core'

/** Everything the pages about the first layer say. */

export const TITLE = 'The first layer'

export type LineSaying = 'waiting' | 'laying' | 'neat' | 'fine' | 'lost'

/** Short enough to read while you are doing it. */
const LAYING: Record<NozzleHeight, string> = {
  low: 'Too low. Let go a bit.',
  right: 'Keep it flat, like an envelope.',
  high: 'Too high. Hold it down.',
}
const HOW_IT_WENT = {
  neat: 'Flat as an envelope. That isn’t going anywhere.',
  fine: 'It’s a bit wavy, but it’s stuck. That’ll do.',
} as const
const HOW = 'Hold to lower the nozzle, let go to raise it, and lay it flat.'
const WHERE = 'Hold to lower the nozzle, let go to raise it, and stay on the lit line.'

/** `height` is how it is going, or for a nest, which way it was wrong: nobody can do better without knowing that. */
export function lineSaying(saying: LineSaying, height: NozzleHeight, { isShown }: Pick<LayerState, 'isShown'>): string {
  switch (saying) {
    case 'waiting': return isShown ? WHERE : HOW
    case 'laying': return LAYING[height]
    case 'lost': return `Too ${height} for too long. It’s coming up off the bed.`
    default: return HOW_IT_WENT[saying]
  }
}
export const LONGEST_LINE = WHERE

export const CORNER_NAMES = ['Back left', 'Back right', 'Front left', 'Front right'] as const

export const PAPER = { loose: 'Loose', drags: 'Just drags', stuck: 'Stuck' } as const
const CORNER_IS = {
  loose: 'is loose. Turn it up.',
  drags: 'just drags. That’s the one.',
  stuck: 'is stuck. Turn it down.',
} as const

const TURN_EACH = 'Turn each knob until the paper just drags.'
const PRESS_LIT = 'Press the lit ones until the paper drags.'
const ALL_FOUR = 'All four just drag. It’ll go down flat.'

/** What the paper is doing at the corner you last turned, or where to start. */
export function cornersSaying(corners: readonly Corner[], last: number | null, isShown: boolean): string {
  if (last === null)
    return isShown ? PRESS_LIT : TURN_EACH
  if (corners.every(corner => paperAt(corner) === 'drags'))
    return ALL_FOUR
  return `${CORNER_NAMES[last]} ${CORNER_IS[paperAt(corners[last]!)]}`
}
export const LONGEST_CORNERS = TURN_EACH
