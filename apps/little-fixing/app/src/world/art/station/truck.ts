import type { Brush } from '../paint'
import { roundThing } from '../kit/shapes'
import { paintBox } from '../kit/small-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** An open truck, left at the end of the siding: 60 by 42. Full of daisies, or half of daisies and half of boxes. */
export function paintTruck(hasBoxes: boolean) {
  return picture(60, 42, (brush) => {
    shade(brush, 2, 38, 56, 4, 0.3)
    for (const x of [8, 39]) {
      roundThing(brush, '#3A3458', x, 28, 13, 13)
      roundThing(brush, '#9A92B4', x + 4, 32, 5, 5)
    }
    outlined(brush, '#33456E', 3, 28, 54, 5)
    // What it grew, which stands up over the side.
    greenery(brush, 5, hasBoxes ? 28 : 55)
    if (hasBoxes) {
      brush.drawImage(paintBox({ wide: 15, tall: 14 }), 38, 6)
      brush.drawImage(paintBox({ wide: 12, tall: 11 }), 27, 9)
    }
    outlined(brush, '#8A4A39', 1, 17, 58, 13)
    for (const plank of [21, 25])
      box(brush, '#6E3F31', 2, plank, 56, 1)
    box(brush, '#B9714F', 2, 18, 56, 1)
    for (const strap of [1, 19, 38, 55]) {
      outlined(brush, '#5A5280', strap, 16, 5, 15)
      box(brush, '#7D74A8', strap + 1, 17, 1, 13)
    }
    // Rust has run down, and one daisy has found a way out at the bottom.
    for (const [x, tall] of [[10, 5], [29, 7], [47, 4]] as const)
      box(brush, '#C4785A', x, 19, 1, tall)
    box(brush, '#4F9A4A', 13, 26, 1, 5)
    daisy(brush, 12, 23)
  })
}

function greenery(brush: Brush, from: number, to: number) {
  for (let x = from; x < to; x++) {
    const tall = 5 + Math.floor(scatter(Math.floor(x / 3), 1, 391) * 6)
    box(brush, PLUM, x, 16 - tall, 1, tall + 3)
    box(brush, x % 3 === 0 ? '#7FD48E' : '#48B06E', x, 17 - tall, 1, tall + 2)
  }
  for (let flower = 0; flower * 5 + from < to - 4; flower++) {
    const [x, y] = [from + 1 + flower * 5, 3 + Math.floor(scatter(flower, 2, 391) * 8)]
    if (flower % 4 === 2)
      poppy(brush, x, y)
    else
      daisy(brush, x, y)
  }
}

function daisy(brush: Brush, x: number, y: number) {
  box(brush, '#FFFFFF', x, y + 1, 4, 2)
  box(brush, '#FFFFFF', x + 1, y, 2, 4)
  box(brush, YELLOW, x + 1, y + 1, 2, 2)
}

function poppy(brush: Brush, x: number, y: number) {
  box(brush, CORAL, x, y, 4, 3)
  box(brush, '#FF9A86', x, y, 2, 1)
  box(brush, PLUM, x + 1, y + 2, 2, 1)
  box(brush, CREAM, x + 3, y, 1, 1)
}
