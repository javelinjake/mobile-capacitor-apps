import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { oval } from '../kit/shapes'
import { box, picture } from '../paint'
import { stringTo } from './pegs'

/** Stepping stones: out from the end of the sea wall, and in to the sandbank at the other side. */
const [LIGHT, MAIN] = PLASTICS.ASA

/** One, 16 by 11, with the sea going round it. */
function stone(brush: Brush, x: number, y: number, frame: number) {
  oval(brush, 'rgba(216, 243, 248, 0.75)', x - 1 - frame, y + 3, 18 + frame * 2, 9)
  oval(brush, '#2A1F3D', x, y, 16, 11)
  oval(brush, '#33456E', x + 1, y + 2, 14, 8)
  oval(brush, MAIN, x + 1, y + 1, 14, 7)
  oval(brush, LIGHT, x + 3, y + 2, 9, 3)
}

export const FROM_THE_WALL = { wide: 40, tall: 86 }
/** From the bottom up: the nearest is one good step from the wall. */
const OUT = [[16, 72], [10, 57], [18, 42], [11, 27], [19, 13], [12, 0]] as const

/** From the wall, going away over the water. */
export function paintStonesOut(look: string) {
  const [stage, frame] = look.split('/')
  return picture(FROM_THE_WALL.wide, FROM_THE_WALL.tall, (brush) => {
    if (stage === 'pegs') {
      stringTo(brush, 20, 85, 25, 26)
    }
    else {
      for (const [x, y] of stage === 'half' ? OUT.slice(0, 3) : OUT)
        stone(brush, x, y, Number(frame))
    }
    // One shoe.
    if (stage === 'half') {
      box(brush, '#2A1F3D', 22, 43, 7, 4)
      box(brush, '#E8604E', 23, 43, 5, 2)
    }
  })
}

export const TO_THE_SAND = { wide: 80, tall: 26 }

/** The other end of them, going off to the right. */
export function paintStonesIn(frame: number) {
  return picture(TO_THE_SAND.wide, TO_THE_SAND.tall, (brush) => {
    for (const [x, y] of [[2, 9], [21, 13], [40, 8], [59, 12]] as const)
      stone(brush, x, y, frame)
  })
}
