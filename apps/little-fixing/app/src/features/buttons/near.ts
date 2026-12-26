import type { Box } from '@/lib/layout'

/** Sideways a thumb that lands this near the pad steers, and this near A or B presses it. In points, on the screen. */
export const NEAR_PAD = 24
export const NEAR_BUTTON = 14

/** How far outside a square box a thumb landed. 0 is on it. */
export function offSquare({ left, top, width, height }: Box, x: number, y: number): number {
  return Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - top - height))
}

/** How far outside a round one. */
export function offRound({ left, top, width }: Box, x: number, y: number): number {
  const half = width / 2
  return Math.max(0, Math.hypot(x - left - half, y - top - half) - half)
}
