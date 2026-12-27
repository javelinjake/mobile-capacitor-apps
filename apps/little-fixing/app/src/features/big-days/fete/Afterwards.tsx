import type { Line } from '@ld/little-fixing-core'
import { said } from './words'

/** What is left to say at a stall once you have had your go, and somebody waving from the next one. Until then it only keeps their place. */
export function Afterwards({ isYet = true, lines }: { isYet?: boolean, lines: readonly (Line | null)[] }) {
  return (
    <div className={`lf-after flex flex-col gap-2 self-center ${isYet ? '' : 'invisible'}`} aria-hidden={!isYet || undefined}>
      {lines.filter(line => line !== null).map(line => <p key={line.words}>{said(line)}</p>)}
    </div>
  )
}
