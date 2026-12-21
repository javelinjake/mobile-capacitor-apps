import type { LiveMomentTrace } from '@ld/pixel-pitch-core'
import { onTarget } from '../../replays/from-live'

// What the manager did in their moment, in a line: where the shot went, how far the run got, or that it was let go.

const NAME = { penalty: 'penalty', freekick: 'free kick', dribble: 'run', save: 'save' } as const

/** Where a shot went, as the manager saw it: "top left", "low right", "down the middle". */
function where(shot: NonNullable<LiveMomentTrace['shot']>): string {
  if (Math.abs(shot.across) > 1)
    return `wide of the ${shot.across < 0 ? 'left' : 'right'} post`
  if (shot.up > 1)
    return 'over the bar'
  const height = shot.up >= 0.6 ? 'top' : shot.up <= 0.3 ? 'low' : ''
  const side = Math.abs(shot.across) < 0.25 ? 'middle' : shot.across < 0 ? 'left' : 'right'
  if (side === 'middle')
    return height === 'top' ? 'high down the middle' : 'down the middle'
  return `${height || 'to the'} ${side}`
}

/** The words for one moment. */
export function liveLine(trace: LiveMomentTrace): string {
  const again = trace.attempts > 1 ? ' At the second go.' : ''
  if (trace.outcome === 'let-go')
    return `You let the ${NAME[trace.kind]} play out.`
  if (trace.outcome === 'expired')
    return `The ${NAME[trace.kind]} ran out before you got to it.`
  const scored = trace.outcome === 'scored'
  switch (trace.kind) {
    case 'penalty':
      return trace.shot
        ? scored ? `You put it ${where(trace.shot)}.${again}` : onTarget(trace.shot) ? `You went ${where(trace.shot)}, and the keeper got there.` : `You put it ${where(trace.shot)}.`
        : scored ? `Scored.${again}` : 'Missed.'
    case 'freekick':
      return scored
        ? `${trace.accuracy === 3 ? 'A perfect strike' : 'Struck well'}, ${trace.shot ? where(trace.shot) : 'into the corner'}.${again}`
        : trace.shot && !onTarget(trace.shot) ? `It went ${where(trace.shot)}.` : 'Not quite the corner. The keeper had it.'
    case 'dribble':
      return scored
        ? `Past all ${trace.beaten ?? 0} and in.${again}`
        : `Past ${trace.beaten ?? 0} before the tackle came in.`
    case 'save':
      return scored
        ? `You got a hand to it${trace.shot ? `, ${where(trace.shot)}` : ''}.${again}`
        : trace.shot ? `It went in ${where(trace.shot)}.` : 'It went in.'
  }
}
