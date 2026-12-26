import type { regattaGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'

/** The flag that says where the wind is: at the finish, back at you, or straight out from the quay towards you. */

export const POLE_TALL = 36

export function paintRaceFlag(brush: Brush, x: number, base: number, wind: regattaGame.Wind, now: number) {
  outlined(brush, '#C99A5B', x - 1, base - POLE_TALL, 3, POLE_TALL)
  roundThing(brush, YELLOW, x - 2, base - POLE_TALL - 3, 5, 5)
  const top = base - POLE_TALL + 2
  if (wind === 'across') {
    // Straight at you, so it is short and wide, and mostly ripples.
    for (let row = 0; row < 15; row++) {
      const sway = Math.round(Math.sin(row * 0.7 - now * 8) * (row / 7))
      const wide = 9 + Math.floor(row / 3)
      box(brush, PLUM, x - 4 + sway - Math.floor(row / 6), top + row, wide + 1, 1)
      box(brush, row % 6 < 3 ? CORAL : CREAM, x - 3 + sway - Math.floor(row / 6), top + row, wide - 1, 1)
    }
    box(brush, PLUM, x - 6 + Math.round(Math.sin(14 * 0.7 - now * 8) * 2), top + 15, 14, 1)
    return
  }
  const way = wind === 'behind' ? 1 : -1
  for (let along = 0; along < 21; along++) {
    const wave = Math.round(Math.sin(along * 0.5 - now * 9) * along / 9)
    const half = 6 - Math.floor(along / 6)
    const at = x + way * (2 + along)
    box(brush, PLUM, at, top + wave + 6 - half, 1, half * 2)
    if (half > 1 && along < 20)
      box(brush, along % 8 < 4 ? CORAL : CREAM, at, top + wave + 7 - half, 1, half * 2 - 2)
  }
}
