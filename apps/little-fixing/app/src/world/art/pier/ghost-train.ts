import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** The front of the ghost train, built into the back wall: 96 wide and 98 tall. The mouth is where he comes down. */

export const GHOST_TRAIN = { width: 96, height: 98 }
/** The mouth, from the front's top left. */
export const MOUTH = { x: 9, y: 34, width: 34, height: 50 }

export function ghostTrain(brush: Brush, x: number, y: number) {
  brush.save()
  brush.translate(x, y)
  hills(brush)
  mouth(brush)
  sign(brush)
  rails(brush)
  brush.restore()
}

/** Painted boards: a purple night, two hills, a house nobody dusts, and a moon with a view. */
function hills(brush: Brush) {
  outlined(brush, '#33295E', 0, 4, 96, 82)
  box(brush, '#4A3C82', 1, 5, 94, 14)
  box(brush, '#3F3471', 1, 19, 94, 16)
  roundThing(brush, '#FFF3C4', 73, 22, 16, 16)
  oval(brush, '#E9D59A', 77, 25, 5, 4)
  oval(brush, '#E9D59A', 83, 31, 3, 3)
  for (let star = 0; star < 12; star++)
    box(brush, '#CFC4F2', 4 + Math.floor(scatter(star, 1, 901) * 88), 22 + Math.floor(scatter(star, 2, 901) * 18), 1, 1)
  for (let across = 0; across < 94; across++) {
    const high = 54 + Math.round(Math.sin(across / 15) * 5 + Math.sin(across / 6) * 2)
    box(brush, '#2B7A72', 1 + across, high, 1, 86 - high - 1)
    box(brush, '#48BDAA', 1 + across, high, 1, 1)
  }
  // The house. One light on, and somebody in it.
  outlined(brush, '#221A40', 54, 35, 20, 23)
  for (let row = 0; row < 8; row++)
    box(brush, PLUM, 63 - row - 3, 27 + row, row * 2 + 7, 1)
  box(brush, '#FFD98A', 58, 40, 4, 6)
  box(brush, PLUM, 60, 40, 1, 6)
  box(brush, '#221A40', 66, 40, 4, 6)
  box(brush, '#FFD98A', 61, 51, 5, 7)
  for (const [left, top] of [[50, 26], [86, 45], [47, 44]] as const) {
    box(brush, PLUM, left, top + 1, 7, 1)
    box(brush, PLUM, left, top, 1, 1)
    box(brush, PLUM, left + 6, top, 1, 1)
    box(brush, PLUM, left + 3, top + 1, 1, 2)
  }
  // Boards.
  for (const joint of [24, 48, 72])
    box(brush, 'rgba(32, 18, 58, 0.25)', joint, 5, 1, 80)
}

/** Teeth above and below, and nothing between them until he comes down. */
function mouth(brush: Brush) {
  const { x, y, width, height } = MOUTH
  outlined(brush, '#C2406B', x - 5, y - 6, width + 10, height + 6)
  box(brush, '#E16E9A', x - 4, y - 5, width + 8, 2)
  outlined(brush, '#150F26', x - 1, y - 1, width + 2, height + 1)
  for (const eye of [x + 4, x + width - 12]) {
    roundThing(brush, '#FFFDF4', eye, y - 15, 9, 11)
    box(brush, PLUM, eye + (eye > x + 12 ? 2 : 4), y - 10, 3, 4)
  }
}

/** In front of whoever is in the mouth: 36 by 52, clear in the middle. */
export function paintTeeth() {
  return picture(MOUTH.width, 10, (brush) => {
    for (let tooth = 0; tooth < 5; tooth++) {
      const x = 1 + tooth * 7
      for (let row = 0; row < 7; row++)
        box(brush, row === 6 ? PLUM : '#FFFDF4', x + Math.floor(row / 2), row, 6 - Math.floor(row / 2) * 2, 1)
    }
  })
}

function sign(brush: Brush) {
  outlined(brush, '#2A1F3D', 5, 0, 86, 15)
  box(brush, CORAL, 6, 1, 84, 1)
  box(brush, CORAL, 6, 13, 84, 1)
  writeMiddle(brush, 'Ghost train', 5, 5, 86, '#9BE6D4')
}

/** Out of one door, all the way along the front, and in at the other. */
function rails(brush: Brush) {
  box(brush, '#3A3458', 0, 84, 96, 14)
  shade(brush, 0, 84, 96, 3, 0.4)
  for (let sleeper = 2; sleeper < 96; sleeper += 9)
    outlined(brush, '#7A4A33', sleeper, 86, 5, 11)
  for (const rail of [87, 93]) {
    box(brush, PLUM, 0, rail, 96, 3)
    box(brush, '#C9CED8', 0, rail, 96, 1)
  }
}

/** One car, two seats, 44 by 34. Once people come, somebody is in it, with both hands on the bar. */
export function paintGhostCar(isTaken: boolean) {
  return picture(44, 36, (brush) => {
    shade(brush, 1, 32, 42, 4, 0.34)
    roundThing(brush, '#5A2A54', 22, 5, 20, 22)
    roundThing(brush, '#8E3F6B', 24, 7, 16, 18)
    if (isTaken)
      brush.drawImage(paintVisitor(4).left.stand, 0, 0, 14, 17, 20, 3, 14, 17)
    outlined(brush, '#6B4BA8', 1, 15, 41, 16)
    box(brush, '#9A7BD6', 2, 16, 39, 2)
    box(brush, '#4A3480', 2, 27, 39, 3)
    // A face on the front. It has seen what is in there.
    roundThing(brush, CREAM, 5, 18, 11, 11)
    box(brush, PLUM, 7, 21, 2, 3)
    box(brush, PLUM, 12, 21, 2, 3)
    box(brush, PLUM, 9, 26, 3, 2)
    line(brush, YELLOW, 21, 21, 38, 21)
    line(brush, YELLOW, 21, 24, 38, 24)
    outlined(brush, '#C9CED8', 17, 11, 3, 9)
    for (const wheel of [6, 30])
      roundThing(brush, '#33294A', wheel, 28, 8, 7)
  })
}

/** The jaw, on a shelf, until he has a new one: 16 by 9. Then only the shelf. */
export function ghostTrainLit(brush: Brush, x: number, y: number) {
  writeMiddle(brush, 'Ghost train', x + 5, y + 5, 86, '#C9FFF2')
  box(brush, '#FFF3C4', x + 58, y + 40, 2, 6)
  box(brush, '#FFF3C4', x + 61, y + 40, 1, 6)
  oval(brush, 'rgba(255, 248, 214, 0.85)', x + 74, y + 23, 14, 14)
}
