import type { ChainView } from '@ld/roomsnug-core'
import { DrawingView } from '@ld/game'
import { chainStrokes, GRID } from '@/lib/doodle/strokes'

/** A finished chain, or a note where a reported one would be. */
export function ChainPicture({ chain, className = '' }: { chain: ChainView, className?: string }) {
  if (chain.hidden)
    return <p className={`flex aspect-[10/9] items-center justify-center p-2 text-center text-xs font-bold ${className}`}>Reported. Hidden.</p>
  return <DrawingView strokes={chainStrokes(chain)} width={GRID.width} height={GRID.height} label={`Drawing: ${chain.prompt}`} className={className} />
}
