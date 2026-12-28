import type { Brush } from '@/world/art/paint'
import { CORAL, scatter, TEAL, YELLOW } from '@/world/art/paint'

/** Milliseconds until the last of it is on the floor. */
export const CONFETTI_LASTS = 3600
const BITS = 18

/** Paper, not much of it, and it does not come round twice. */
export function paintConfetti(brush: Brush, width: number, height: number, since: number) {
  for (let bit = 0; bit < BITS; bit++) {
    const down = since / 11 - scatter(bit, 1) * 40
    if (down < 0 || down > height)
      continue
    brush.fillStyle = [CORAL, YELLOW, TEAL][bit % 3]!
    brush.fillRect(Math.round(width * scatter(bit, 2) + 3 * Math.sin(since / 170 + bit)), Math.round(down), 2, bit % 2 + 1)
  }
}
