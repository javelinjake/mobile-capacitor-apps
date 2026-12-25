import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { line, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** What you sit on, what Len drives with, and what comes in through the windows when the lighthouse is lit. */

const HONEY = tones('honey')
const BRASS = tones('brass')

/**
 * A seat from the side, facing the front, which is the left. It is drawn over whoever is in it, up to the lap, so they are
 * sitting down. Its tile starts 3 along. 28 by 31.
 */
export function paintSeat(isDrivers: boolean) {
  return picture(28, 31, (brush) => {
    shade(brush, 2, 27, 24, 4)
    // The back of it, and the loop you hold on by as you go past.
    outlined(brush, BRASS.main, 19, 0, 7, 6)
    brush.clearRect(21, 2, 3, 2)
    outlined(brush, HONEY.shade, 20, 4, 7, 23)
    outlined(brush, CORAL, 18, 5, 6, 19)
    box(brush, '#F78E7C', 19, 6, 1, 17)
    if (isDrivers)
      cloth(brush)
    // The cushion, then the end of the bench in front of it. Low enough to see who is sitting here.
    outlined(brush, CORAL, 2, 20, 20, 5)
    box(brush, '#F78E7C', 3, 21, 18, 1)
    outlined(brush, HONEY.main, 3, 23, 23, 6)
    box(brush, HONEY.light, 4, 24, 21, 1)
    for (const slat of [9, 15, 21])
      box(brush, HONEY.shade, slat, 25, 1, 3)
    for (const foot of [4, 21])
      box(brush, '#3A3458', foot, 28, 4, 2)
  })
}

/** Clean. Somebody has washed it once a week since the tram stopped. */
function cloth(brush: Brush) {
  outlined(brush, '#FFFFFF', 17, 3, 11, 8)
  box(brush, '#D3EEF6', 18, 8, 9, 1)
}

/** The driver's end, from the side: a brass stand with your lever in it, or what is left of it. 24 by 46. */
export function paintLever(isPulled: boolean, isSnapped = false) {
  return picture(24, 46, (brush) => {
    shade(brush, 1, 42, 16, 4)
    outlined(brush, '#2B8C6E', 0, 22, 15, 22)
    box(brush, '#4DB592', 1, 23, 2, 20)
    box(brush, '#1E6653', 1, 40, 13, 3)
    outlined(brush, BRASS.main, 0, 17, 16, 7)
    box(brush, BRASS.light, 1, 18, 14, 1)
    // How fast. It goes from slow to nearly.
    roundThing(brush, '#FFF3DC', 2, 27, 11, 11)
    line(brush, CORAL, 7, 32, isPulled ? 10 : 5, isPulled ? 30 : 29)
    if (isSnapped) {
      outlined(brush, '#C9CED8', 6, 12, 5, 6)
      box(brush, PLUM, 6, 12, 2, 1)
      box(brush, PLUM, 9, 12, 1, 2)
      return
    }
    const [x, y] = isPulled ? [19, 9] : [14, 4]
    line(brush, PLUM, 7, 17, x - 1, y, 3)
    line(brush, '#E6EAF2', 8, 17, x, y + 1)
    roundThing(brush, YELLOW, x - 3, y - 4, 8, 8)
    box(brush, '#FFF3C4', x - 1, y - 2, 2, 2)
  })
}

/** On its bracket by the way in. 17 by 24. */
export function paintBell() {
  return picture(17, 24, (brush) => {
    shade(brush, 4, 21, 11, 3)
    box(brush, PLUM, 1, 2, 3, 21)
    box(brush, BRASS.shade, 2, 3, 1, 19)
    box(brush, PLUM, 1, 1, 10, 3)
    box(brush, BRASS.main, 2, 2, 8, 1)
    outlined(brush, BRASS.main, 7, 4, 6, 5)
    outlined(brush, BRASS.main, 5, 7, 10, 6)
    outlined(brush, BRASS.light, 4, 11, 12, 4)
    box(brush, BRASS.light, 7, 8, 2, 4)
    box(brush, CORAL, 9, 15, 2, 5)
    box(brush, PLUM, 9, 20, 2, 1)
  })
}

/** The lighthouse, coming round. It leans, because it comes in from up and behind. 90 by 128. */
export function paintBeam() {
  return picture(90, 128, (brush) => {
    for (let row = 0; row < 128; row++) {
      const lean = Math.round((128 - row) * 0.2)
      for (const [inset, strength] of [[0, 0.12], [8, 0.14], [18, 0.18]] as const)
        box(brush, `rgba(255, 243, 208, ${strength})`, lean + inset, row, 62 - inset * 2, 1)
    }
  })
}
