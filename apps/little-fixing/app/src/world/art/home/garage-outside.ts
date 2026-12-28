import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { snowOnRoof } from '../kit/roofs'
import { within } from '../kit/shapes'
import { box, CORAL, courses, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** The garage on the end of your house: shut with a price on it, then yours. */

export const GARAGE_DOOR = { width: 34, height: 32 }
const WALL = { width: 42, height: 42 }
const ROOF = 21

/** The walls and roof, built on to the house at `x`, with its feet at `feet`. The door goes on by itself. */
export function garage(brush: Brush, x: number, feet: number) {
  const top = feet - WALL.height
  shade(brush, x, feet - 2, WALL.width + 6, 7, 0.3)
  box(brush, PLUM, x, top, WALL.width + 1, WALL.height + 1)
  courses(brush, { x, y: top, width: WALL.width, height: WALL.height }, { width: 10, height: 4 }, '#A9543D', ['#C46A50'])
  for (const [brickX, brickY] of [[36, 12], [37, 28], [0, 20]] as const)
    box(brush, '#DB8468', x + brickX, top + brickY, 4, 2)
  leanTo(brush, x, top - ROOF + 3)
}

/** The same blue tiles as the house, sloping away from it. */
function leanTo(brush: Brush, x: number, y: number) {
  const wide = WALL.width + 6
  for (let row = 0; row < ROOF; row++) {
    const inset = Math.max(0, 7 - Math.floor(row / 2))
    const tile = row % 6
    box(brush, PLUM, x, y + row, wide - inset + 1, 1)
    box(brush, row > ROOF - 4 ? '#41538A' : tile === 0 ? '#7F95CC' : tile === 5 ? '#41538A' : '#5A6FA8', x, y + row, wide - inset, 1)
    if (tile > 0 && tile < 5 && row < ROOF - 3) {
      for (let seam = 4 + (Math.floor(row / 6) % 2) * 4; seam < wide - inset; seam += 8)
        box(brush, '#41538A', x + seam, y + row, 1, 1)
    }
  }
  box(brush, PLUM, x, y - 1, wide - 6, 1)
  box(brush, PLUM, x, y + ROOF, wide + 1, 1)
  // Where it meets the house, somebody ran out of tiles.
  box(brush, '#98A1B3', x, y, 2, ROOF - 3)
  snowOnRoof(brush, x, y, wide - 6, { deep: ROOF, lean: 0 })
}

/** Up and over. Shut it has weeds along the bottom. Open you can see right in. */
export function paintGarageDoor(isOpen: boolean) {
  const { width, height } = GARAGE_DOOR
  return picture(width, height, (brush) => {
    box(brush, CREAM, 0, 0, width, height)
    box(brush, '#D8C9AC', 0, 0, 1, height)
    box(brush, '#D8C9AC', width - 1, 0, 1, height)
    box(brush, PLUM, 1, 2, width - 2, height - 2)
    if (isOpen) {
      inside(brush)
      panels(brush, 6)
    }
    else {
      panels(brush, height - 3)
      weeds(brush)
    }
  })
}

/** Painted once, in the green that was going cheap. `deep` is how much of it hangs down. */
function panels(brush: Brush, deep: number) {
  within(brush, 2, 2, GARAGE_DOOR.width - 4, deep, () => {
    box(brush, '#8FC9A6', 2, 2, 30, 30)
    for (let x = 6; x < 32; x += 5)
      box(brush, '#6FA98A', x, 2, 1, 30)
    box(brush, '#B5DDC2', 2, 2, 30, 1)
    if (deep > 10) {
      for (const pane of [4, 14, 24]) {
        box(brush, PLUM, pane, 5, 7, 6)
        box(brush, '#6FA9C9', pane + 1, 6, 5, 4)
        box(brush, '#A9D6E8', pane + 1, 6, 2, 2)
      }
    }
    // The handle, and the light under it.
    box(brush, PLUM, 14, 2 + deep - 4, 7, 2)
    box(brush, '#6FA98A', 2, 2 + deep - 1, 30, 1)
  })
}

function weeds(brush: Brush) {
  for (const [x, tall] of [[2, 4], [4, 6], [5, 3], [11, 3], [23, 4], [25, 7], [27, 5], [30, 3]] as const) {
    box(brush, '#2F8A57', x, 32 - tall, 1, tall)
    box(brush, '#7FD48E', x + 1, 33 - tall, 1, 2)
  }
  box(brush, '#FFE08A', 25, 24, 2, 2)
}

/** Two printers on a bench, a long way back, and the corner of a car. */
function inside(brush: Brush) {
  box(brush, '#33284A', 2, 2, 30, 30)
  box(brush, '#463A5E', 2, 22, 30, 10)
  for (const x of [13, 22]) {
    box(brush, '#5A5280', x, 11, 7, 7)
    box(brush, '#E9B13F', x + 1, 16, 5, 1)
    box(brush, '#BFB6D8', x, 18, 7, 2)
  }
  box(brush, '#A2683A', 11, 20, 20, 2)
  box(brush, '#7A4A2B', 12, 22, 2, 5)
  box(brush, '#7A4A2B', 28, 22, 2, 5)
  box(brush, '#8FA3E8', 2, 19, 7, 10)
  box(brush, '#6C7FC4', 2, 26, 7, 3)
}

/** What shines in there after dark, for the same place as the open door. */
export function paintGarageLit() {
  const { width, height } = GARAGE_DOOR
  return picture(width, height + 8, (brush) => {
    box(brush, 'rgba(255, 217, 138, 0.42)', 2, 8, 30, 24)
    for (const x of [13, 22]) {
      box(brush, '#FFE08A', x + 1, 12, 5, 4)
      box(brush, '#5BE0A0', x + 5, 18, 1, 1)
    }
    // And out on to the bricks.
    for (let step = 0; step < 6; step++)
      box(brush, `rgba(255, 233, 168, ${0.42 - step * 0.06})`, 2 - Math.floor(step / 2), 32 + step, 30 + Math.floor(step / 2) * 2, 1)
  })
}

/** A board on a string, with the price on it. */
export function paintForSale(price: number) {
  return picture(36, 26, (brush) => {
    for (let step = 0; step < 9; step++) {
      box(brush, '#7A4A33', 9 + step, 8 - step, 1, 1)
      box(brush, '#7A4A33', 26 - step, 8 - step, 1, 1)
    }
    outlined(brush, CREAM, 0, 8, 36, 17)
    box(brush, CORAL, 1, 9, 34, 7)
    writeMiddle(brush, 'For sale', 0, 10, 36, CREAM)
    writeMiddle(brush, `£${price}`, 0, 18, 36, PLUM)
  })
}

/** The board that goes up over the door the day you move in. */
export function paintMendingBoard() {
  return picture(38, 9, (brush) => {
    outlined(brush, YELLOW, 0, 0, 38, 9)
    box(brush, '#FFE08A', 1, 1, 36, 1)
    writeMiddle(brush, 'Mending', 0, 2, 38, PLUM)
  })
}
