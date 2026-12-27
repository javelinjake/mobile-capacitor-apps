import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { soil } from '../kit/ground'
import { plantedNow } from '../kit/months'
import { seedlings, vegetables } from '../kit/vegetables'
import { box, outlined, picture, shade } from '../paint'
import { pegsRound } from './pegs'

/** Two raised beds side by side, 80 by 28, at a height you can sit at. */
const [LIGHT, MAIN] = PLASTICS.PETG
const EACH = 38

/** What is up. There is always something: leeks stand all winter. */
function plants(brush: Brush, x: number, isSecond: boolean) {
  const state = plantedNow('beds')
  if (isSecond) {
    vegetables(brush, x + 3, 2, EACH - 5, 'leek', 0)
    return
  }
  if (state === 'out')
    vegetables(brush, x + 2, 5, EACH - 3, 'lettuce', 0)
  else
    seedlings(brush, x + 3, 9, EACH - 6)
}

function bed(brush: Brush, x: number, isSecond: boolean, isDone: boolean) {
  outlined(brush, MAIN, x, 7, EACH, 18)
  soil(brush, x + 2, 8, EACH - 4, 7)
  if (isDone)
    plants(brush, x, isSecond)
  if (!isDone && isSecond) {
    // No front on this one yet, only the soil.
    soil(brush, x + 1, 15, EACH - 2, 9)
    return
  }
  outlined(brush, MAIN, x, 14, EACH, 11)
  box(brush, LIGHT, x + 1, 15, EACH - 2, 1)
  box(brush, '#1E7470', x + 1, 20, EACH - 2, 1)
  for (const foot of [x + 3, x + EACH - 6])
    box(brush, '#1E7470', foot, 16, 2, 8)
}

export function paintRaisedBeds(look: 'pegs' | 'half' | 'done') {
  return picture(82, 28, (brush) => {
    if (look === 'pegs') {
      pegsRound(brush, 0, 3, EACH, 13)
      pegsRound(brush, EACH + 4, 3, EACH, 13)
      return
    }
    shade(brush, 1, 23, 80, 5)
    bed(brush, 0, false, look === 'done')
    bed(brush, EACH + 4, true, look === 'done')
    if (look === 'done') {
      // The trowel, on its string.
      box(brush, '#FFF3DC', 34, 15, 1, 3)
      outlined(brush, '#E8604E', 33, 17, 4, 4)
      outlined(brush, '#C9CED8', 33, 20, 4, 5)
    }
  })
}
