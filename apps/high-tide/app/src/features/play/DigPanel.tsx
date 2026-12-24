import type { Beach } from '@ld/high-tide-core'
import type { Spade } from './use-spade'
import { scoopsFor } from '@ld/high-tide-core'
import { SegmentedControl } from '@ld/mobile-ui'
import { Spades } from '@/components/icons'
import { scoopsLeft } from '@/lib/words'

const TOOLS = [{ value: 'pile', label: 'Pile' }, { value: 'dig', label: 'Dig' }]

function hintFor({ hasStarted, last, isDigging }: Spade, { used, left, isTapping, isFirst }: { used: number, left: number, isTapping: boolean, isFirst: boolean }): string {
  if (left === 0)
    return 'That’s all your sand. Let the tide in, or undo one.'
  if (last === 'does-nothing')
    return 'There’s no sand to move there. That one’s free.'
  if (isTapping)
    return hasStarted ? 'Now tap where it ends.' : 'Tap where a scoop starts, then where it ends.'
  if (isFirst && used === 0)
    return 'A wall can be as long as the dotted ring.'
  return isDigging ? 'Drag to dig a channel. Water likes to run along them.' : 'Drag to shape the sand. Each drag is one scoop.'
}

export interface DigPanelProps {
  beach: Beach
  spade: Spade
  used: number
  isTapping: boolean
  /** The very first beach, where nobody has done this before. */
  isFirst: boolean
  onUndo: () => void
  onTide: () => void
}

/** Pile or dig, what sand is left, and the button that brings the sea. */
export function DigPanel({ beach, spade, used, isTapping, isFirst, onUndo, onTide }: DigPanelProps) {
  const of = scoopsFor(beach)
  const left = of - used
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="tools w-[9.875rem] shrink-0">
          <SegmentedControl label="What a drag does" options={TOOLS} value={spade.isDigging ? 'dig' : 'pile'} onChange={value => spade.setDigging(value === 'dig')} />
        </div>
        <div className="flex min-w-0 flex-col items-end">
          <p className="text-[1.0625rem] font-bold leading-snug">{scoopsLeft(left)}</p>
          <Spades left={left} of={of} />
        </div>
      </div>
      <p className="mt-2.5 min-h-[3rem] text-[1.0625rem] leading-snug short:mt-1">{hintFor(spade, { used, left, isTapping, isFirst })}</p>
      <div className="mt-1 flex gap-3">
        <button type="button" className="btn btn-neutral w-[5.25rem] shrink-0 min-[22.5rem]:w-[6.25rem] px-0 disabled:bg-panel-raised/50 disabled:text-white/40" disabled={used === 0} onClick={onUndo}>Undo</button>
        <button type="button" className="btn btn-secondary min-w-0 flex-1 whitespace-nowrap px-2" onClick={onTide}>Let the tide in</button>
      </div>
    </>
  )
}
