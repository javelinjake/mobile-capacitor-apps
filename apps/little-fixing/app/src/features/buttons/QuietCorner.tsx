import type { PointerEvent } from 'react'
import type { Box } from '@/lib/layout'

/**
 * The part of the screen that belongs to a set of buttons, sideways. It lies under them and over the village, and a thumb
 * that misses them lands on it: a near miss counts as the button, and anything else goes nowhere. Put it first inside the
 * buttons, so they stay on top and hear what lands on it.
 */
export function QuietCorner({ box, onPointerDown }: { box: Box, onPointerDown?: (event: PointerEvent<HTMLElement>) => void }) {
  return <div data-testid="quiet" className="pointer-events-auto absolute touch-none" style={box} onPointerDown={onPointerDown} />
}
