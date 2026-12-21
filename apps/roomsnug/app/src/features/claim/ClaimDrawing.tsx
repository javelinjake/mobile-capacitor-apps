import type { ClaimDrawingView } from '@ld/roomsnug-core'
import { DrawingView } from '@ld/game'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { sentStroke } from '@/lib/doodle/strokes'

const GRID = DEFAULT_CONFIG.claim.drawing.grid

/** A claim drawing, or a note where a reported one would be. */
export function ClaimDrawing({ drawing, label, className = '' }: { drawing: ClaimDrawingView, label: string, className?: string }) {
  if (drawing.hidden)
    return <p className={`flex aspect-[10/9] items-center justify-center p-2 text-center text-xs font-bold ${className}`}>Reported. Hidden.</p>
  return <DrawingView strokes={drawing.strokes.map(sentStroke)} width={GRID.width} height={GRID.height} label={label} className={className} />
}
