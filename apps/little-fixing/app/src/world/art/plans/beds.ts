import type { Month } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { soil } from '../kit/ground'
import { dressNow } from '../kit/months'
import { marrowLeaf, seedlings, vegetables } from '../kit/vegetables'
import { box, outlined, picture, PLUM, shade } from '../paint'
import { pegsRound } from './pegs'

/** Two raised beds side by side, 80 by 28, at a height you can sit at. */
const [LIGHT, MAIN] = PLASTICS.PETG
const EACH = 38

/** What is up in the first one, a month at a time. The other one has leeks in, which stand all year. The words are the core’s `inTheBeds`. */
const UP: Record<Month, (brush: Brush, x: number) => void> = {
  May: (brush, x) => vegetables(brush, x + 2, 5, EACH - 3, 'lettuce', 0),
  June: (brush, x) => vegetables(brush, x + 2, 8, EACH - 3, 'strawberry', 0),
  July: (brush, x) => vegetables(brush, x + 3, 6, EACH - 5, 'onion', 0),
  August: (brush, x) => vegetables(brush, x + 2, 6, EACH - 3, 'beetroot', 0),
  September: (brush, x) => vegetables(brush, x + 2, 6, EACH - 3, 'carrot', 0),
  October: (brush, x) => vegetables(brush, x + 2, 5, EACH - 3, 'pumpkin', 0),
  November: (brush, x) => vegetables(brush, x + 3, 4, EACH - 5, 'leek', 0),
  December: (brush, x) => {
    vegetables(brush, x + 3, 4, EACH - 5, 'leek', 0)
    tinsel(brush, x + 3)
  },
  January: (brush, x) => jars(brush, x, false),
  February: (brush, x) => jars(brush, x, true),
  March: (brush, x) => {
    seedlings(brush, x + 3, 9, EACH - 6)
    for (const stick of [6, 17, 28])
      box(brush, '#E2B97F', x + stick, 4, 2, 7)
  },
  April: (brush, x) => {
    seedlings(brush, x + 3, 9, 18)
    marrowLeaf(brush, x + 21, 3)
    box(brush, '#E2B97F', x + 19, 4, 2, 7)
  },
}

function tinsel(brush: Brush, x: number) {
  for (let bit = 0; bit < 16; bit++)
    box(brush, bit % 3 ? '#E8604E' : '#FFE9A8', x + bit * 2, 7 + (bit % 6 < 3 ? bit % 3 : 2 - bit % 3), 2, 2)
}

/** Four jam jars upside down, and something under the third one or not. */
function jars(brush: Brush, x: number, isGreen: boolean) {
  for (let jar = 0; jar < 4; jar++) {
    const left = x + 3 + jar * 8
    box(brush, PLUM, left, 5, 7, 8)
    box(brush, '#D3EEF6', left + 1, 6, 5, 6)
    box(brush, '#FFFFFF', left + 1, 6, 1, 5)
    if (jar === 2 && isGreen) {
      box(brush, '#48B06E', left + 3, 8, 1, 4)
      box(brush, '#48B06E', left + 2, 8, 3, 1)
    }
  }
}

function bed(brush: Brush, x: number, isSecond: boolean, isDone: boolean) {
  outlined(brush, MAIN, x, 7, EACH, 18)
  soil(brush, x + 2, 8, EACH - 4, 7)
  if (isDone && isSecond)
    vegetables(brush, x + 3, 2, EACH - 5, 'leek', 0)
  else if (isDone)
    UP[dressNow().month](brush, x)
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
